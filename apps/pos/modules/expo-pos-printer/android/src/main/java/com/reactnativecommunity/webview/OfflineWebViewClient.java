package com.reactnativecommunity.webview;

import android.graphics.Bitmap;
import android.net.http.SslError;
import android.webkit.*;
import com.posmivo.posprinter.OfflineShell;

/** Keep React Native's navigation, bridge, TLS and lifecycle callbacks intact. */
public final class OfflineWebViewClient extends RNCWebViewClient {
  private final RNCWebViewClient original;
  private final OfflineShell shell;
  public OfflineWebViewClient(RNCWebViewClient original, OfflineShell shell) {
    this.original = original;
    this.shell = shell;
  }
  @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
    if ("GET".equals(request.getMethod())) {
      WebResourceResponse cached = shell.response(request.getUrl().toString());
      if (cached != null) return cached;
    }
    return original.shouldInterceptRequest(view, request);
  }
  @Override public void onPageStarted(WebView view, String url, Bitmap icon) { original.onPageStarted(view,url,icon); }
  @Override public void onPageFinished(WebView view, String url) { original.onPageFinished(view,url); }
  @Override public void doUpdateVisitedHistory(WebView view, String url, boolean reload) { original.doUpdateVisitedHistory(view,url,reload); }
  @Override public boolean shouldOverrideUrlLoading(WebView view, String url) { return original.shouldOverrideUrlLoading(view,url); }
  @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return original.shouldOverrideUrlLoading(view,request); }
  @Override public void onReceivedError(WebView view, int code, String description, String url) { original.onReceivedError(view,code,description,url); }
  @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) { original.onReceivedHttpError(view,request,response); }
  @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) { original.onReceivedSslError(view,handler,error); }
  @Override public void onReceivedHttpAuthRequest(WebView view, HttpAuthHandler handler, String host, String realm) { original.onReceivedHttpAuthRequest(view,handler,host,realm); }
  @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) { return original.onRenderProcessGone(view,detail); }
  @Override public void setProgressChangedFilter(RNCWebView.ProgressChangedFilter filter) { original.setProgressChangedFilter(filter); }
  @Override public void setBasicAuthCredential(RNCBasicAuthCredential credential) { original.setBasicAuthCredential(credential); }
}
