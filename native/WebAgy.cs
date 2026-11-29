using System;
using System.IO;
using System.Net;
using System.Text;
using System.Drawing;
using System.Threading;
using System.Diagnostics;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Runtime.Versioning.TargetFramework(".NETFramework,Version=v4.8")]

internal static class WebAgy
{
    private static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
    private const string Address = "http://127.0.0.1:3008";
    private static readonly string StatePath = Environment.GetEnvironmentVariable("GEMINI_WORKSPACE_STATE") ?? Path.Combine(Root, ".local", "state");
    private static string language = "en";
    private static string NormalizeLanguage(object value) { return Convert.ToString(value) == "zh-CN" ? "zh-CN" : "en"; }
    private static string T(string chinese, string english) { return language == "en" ? english : chinese; }
    private static string WindowTitle { get { return T("WebAgy — Gemini 本地工作台", "WebAgy — Local Workspace for Gemini"); } }
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr LoadLibrary(string name);

    private sealed class LocalClient : WebClient
    {
        public LocalClient() { Proxy = null; Encoding = Encoding.UTF8; }
        protected override WebRequest GetWebRequest(Uri address) { var request = base.GetWebRequest(address); request.Timeout = 2000; return request; }
    }
    private static bool Healthy()
    {
        try { using (var client = new LocalClient()) {
            var health = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(client.DownloadString(Address + "/healthz"));
            object value; if (health.TryGetValue("language", out value)) language = NormalizeLanguage(value);
            if (!health.TryGetValue("app", out value)) return false;
            var app = Convert.ToString(value);
            return app == "webagy" || app == "gemini-workspace";
        } }
        catch { return false; }
    }
    private static bool StartBackend()
    {
        var launch = Path.Combine(Root, "Launch.ps1");
        var shell = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell\\v1.0\\powershell.exe");
        var info = new ProcessStartInfo(shell, "-NoProfile -NonInteractive -File \"" + launch + "\" -NoWindow");
        info.WorkingDirectory = Root; info.UseShellExecute = false; info.CreateNoWindow = true; info.WindowStyle = ProcessWindowStyle.Hidden;
        info.RedirectStandardOutput = true; info.RedirectStandardError = true;
        using (var process = Process.Start(info))
        {
            process.BeginOutputReadLine(); process.BeginErrorReadLine();
            if (!process.WaitForExit(20000)) { try { process.Kill(); } catch { } return false; }
            return process.ExitCode == 0 && Healthy();
        }
    }
    private static void OpenInBrowser(string url)
    {
        Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
    }
    private sealed class WorkbenchWindow : Form
    {
        private const int WindowCaption = 0x00C00000;
        private const string DesktopFrameQuery = "?desktopFrame=1";
        private readonly WebView2 view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(245, 247, 243) };
        private bool unifiedCaption;

        protected override CreateParams CreateParams
        {
            get
            {
                var parameters = base.CreateParams;
                // Keep Windows' resizable frame and system menu when the page supplies the caption.
                if (unifiedCaption) parameters.Style &= ~WindowCaption;
                return parameters;
            }
        }

        public WorkbenchWindow()
        {
            Text = WindowTitle;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            AutoScaleMode = AutoScaleMode.Dpi;
            StartPosition = FormStartPosition.Manual;
            var screen = Screen.FromPoint(Cursor.Position);
            Bounds = DefaultBounds(screen.Bounds, screen.WorkingArea);
            Controls.Add(view);
        }

        private static Rectangle DefaultBounds(Rectangle display, Rectangle area)
        {
            const int referenceWidth = 1580, referenceHeight = 1210;
            var displayScale = Math.Min(display.Width / 2560.0, display.Height / 1440.0);
            var availableScale = Math.Min((double)area.Width / referenceWidth, (double)area.Height / referenceHeight);
            var scale = Math.Min(displayScale, availableScale);
            var width = (int)Math.Round(referenceWidth * scale);
            var height = (int)Math.Round(referenceHeight * scale);
            return new Rectangle(area.Left + (area.Width - width) / 2, area.Top + (area.Height - height) / 2, width, height);
        }
        private static bool Local(Uri uri) { return uri.GetLeftPart(UriPartial.Authority) == Address; }

        private void ReportWindowState()
        {
            if (!unifiedCaption || IsDisposed || view.CoreWebView2 == null) return;
            view.CoreWebView2.PostWebMessageAsJson(WindowState == FormWindowState.Maximized ? "{\"maximized\":true}" : "{\"maximized\":false}");
        }

        protected override void OnResize(EventArgs e)
        {
            base.OnResize(e);
            ReportWindowState();
        }

        private void HandleWindowMessage(object sender, CoreWebView2WebMessageReceivedEventArgs args)
        {
            Uri source;
            if (!Uri.TryCreate(args.Source, UriKind.Absolute, out source) || !Local(source) ||
                source.AbsolutePath != "/" || source.Query != DesktopFrameQuery) return;
            string command;
            try { command = args.TryGetWebMessageAsString(); }
            catch (ArgumentException) { return; }
            if (command == "window:ready")
            {
                if (!unifiedCaption) { unifiedCaption = true; UpdateStyles(); }
                ReportWindowState();
                return;
            }
            if (!unifiedCaption) return;
            switch (command)
            {
                case "window:minimize": WindowState = FormWindowState.Minimized; break;
                case "window:maximize":
                    WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized;
                    break;
                case "window:close": BeginInvoke(new Action(Close)); break;
            }
        }

        private static void OpenExternal(string value)
        {
            Uri uri;
            if (Uri.TryCreate(value, UriKind.Absolute, out uri) && uri.Scheme == Uri.UriSchemeHttps) OpenInBrowser(uri.AbsoluteUri);
        }
        protected override async void OnShown(EventArgs e)
        {
            base.OnShown(e);
            try
            {
                LoadLibrary(Path.Combine(Root, "runtime", "webview2", "WebView2Loader.dll"));
                var profile = Path.Combine(StatePath, "webview2");
                var environment = await CoreWebView2Environment.CreateAsync(null, profile);
                if (IsDisposed) return;
                await view.EnsureCoreWebView2Async(environment);
                if (IsDisposed) return;
                var core = view.CoreWebView2;
                core.Settings.AreHostObjectsAllowed = false;
                core.NavigationStarting += (sender, args) => {
                    Uri uri;
                    if (Uri.TryCreate(args.Uri, UriKind.Absolute, out uri) && Local(uri)) return;
                    args.Cancel = true;
                    if (args.IsUserInitiated) OpenExternal(args.Uri);
                };
                core.NewWindowRequested += (sender, args) => { args.Handled = true; if (args.IsUserInitiated) OpenExternal(args.Uri); };
                core.DocumentTitleChanged += (sender, args) => { if (!String.IsNullOrEmpty(core.DocumentTitle)) Text = core.DocumentTitle; };
                var panelAddress = Address;
                try
                {
                    core.Settings.IsNonClientRegionSupportEnabled = true;
                    core.WebMessageReceived += HandleWindowMessage;
                    panelAddress += "/" + DesktopFrameQuery;
                }
                catch (NotImplementedException) { /* Older WebView2 runtimes retain the system caption. */ }
                core.Navigate(panelAddress);
            }
            catch
            {
                if (IsDisposed) return;
                OpenInBrowser(Address);
                Close();
            }
        }
    }
    private static bool StopBackend()
    {
        if (!Healthy()) return true;
        try
        {
            using (var client = new LocalClient())
            {
                var state = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(client.DownloadString(Address + "/api/state"));
                client.Headers["Content-Type"] = "application/json";
                client.Headers["X-Workspace-Csrf"] = Convert.ToString(state["csrf"]);
                client.UploadString(Address + "/api/shutdown", "POST", "{}");
            }
            for (var i = 0; i < 15; i++) { Thread.Sleep(100); if (!Healthy()) return true; }
        }
        catch { return !Healthy(); }
        return false;
    }
    private sealed class TrayContext : ApplicationContext
    {
        private readonly NotifyIcon tray;
        private readonly System.Windows.Forms.Timer timer;
        private WorkbenchWindow panel;
        private int missed;
        private void OpenPanel()
        {
            if (!Healthy() && !StartBackend()) return;
            if (panel == null || panel.IsDisposed) { panel = new WorkbenchWindow(); panel.Show(); }
            else { if (panel.WindowState == FormWindowState.Minimized) panel.WindowState = FormWindowState.Normal; panel.Activate(); }
        }
        public TrayContext(EventWaitHandle openRequest)
        {
            var menu = new ContextMenuStrip();
            var openItem = menu.Items.Add(T("打开 WebAgy", "Open WebAgy"), null, (sender, args) => OpenPanel());
            menu.Items.Add(new ToolStripSeparator());
            var stopItem = menu.Items.Add(T("停止服务并退出", "Stop service and quit"), null, (sender, args) => {
                if (StopBackend()) ExitThread();
                else MessageBox.Show(T("服务暂时未能停止，请稍后重试。工作台仍保留在托盘中。", "The service has not stopped yet. Please retry; WebAgy remains in the system tray."), "WebAgy", MessageBoxButtons.OK, MessageBoxIcon.Information);
            });
            tray = new NotifyIcon { Text = T("WebAgy · Gemini 本地工作台", "WebAgy · Local Workspace for Gemini"), Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath), ContextMenuStrip = menu, Visible = true };
            tray.DoubleClick += (sender, args) => OpenPanel();
            timer = new System.Windows.Forms.Timer { Interval = 750 };
            timer.Tick += (sender, args) => {
                if (openRequest.WaitOne(0)) OpenPanel();
                if (Healthy()) missed = 0; else if (++missed >= 6) { ExitThread(); return; }
                openItem.Text = T("打开 WebAgy", "Open WebAgy");
                stopItem.Text = T("停止服务并退出", "Stop service and quit");
                tray.Text = T("WebAgy · Gemini 本地工作台", "WebAgy · Local Workspace for Gemini");
            };
            timer.Start(); OpenPanel();
        }
        protected override void ExitThreadCore() { timer.Stop(); timer.Dispose(); if (panel != null) panel.Dispose(); tray.Visible = false; tray.Dispose(); base.ExitThreadCore(); }
    }
    [STAThread]
    private static int Main(string[] args)
    {
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        bool startedOnLogin = Array.IndexOf(args, "--startup") >= 0;
        try {
            var saved = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(Path.Combine(StatePath, "config.json")));
            object value; if (saved.TryGetValue("language", out value)) language = NormalizeLanguage(value);
        } catch { }
        bool created;
        using (var mutex = new Mutex(true, "Local\\WebAgy-LocalWorkspace", out created))
        using (var openRequest = new EventWaitHandle(false, EventResetMode.AutoReset, "Local\\WebAgy-OpenPanel"))
        {
            bool ownsMutex = created;
            try
            {
                if (!ownsMutex)
                {
                    try { ownsMutex = mutex.WaitOne(0); }
                    catch (AbandonedMutexException) { ownsMutex = true; }
                }
                if (!ownsMutex) { openRequest.Set(); return 0; }
                if (!StartBackend()) {
                    if (!startedOnLogin) MessageBox.Show(T("WebAgy 未能启动。请完整解压软件；源码版请先运行 Setup.ps1。\n\n运行日志位于 .local\\state。", "WebAgy could not start. Fully extract the package; for a source build, run Setup.ps1 first.\n\nLogs are in .local\\state."), "WebAgy", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return 1;
                }
                Application.Run(new TrayContext(openRequest)); return 0;
            }
            catch { if (!startedOnLogin) MessageBox.Show(T("启动未完成，请重新打开 WebAgy。请保留软件目录和 .local 中的运行依赖。", "Startup did not finish. Reopen WebAgy and keep its software folder and .local runtime dependencies together."), "WebAgy", MessageBoxButtons.OK, MessageBoxIcon.Information); return 1; }
            finally { if (ownsMutex) mutex.ReleaseMutex(); }
        }
    }
}
