package org.pocketplasmid.viewer;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.File;
import android.os.Environment;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicLong;

@CapacitorPlugin(name = "Documents")
public class DocumentPlugin extends Plugin {
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final AtomicLong latest = new AtomicLong();
    private static final int LIMIT = 4 * 1024 * 1024;
    @PluginMethod public void shareFeedback(PluginCall call) {
        String text=call.getString("text", "");
        if (text.isEmpty() || text.length()>2100) { call.reject("Invalid feedback length"); return; }
        Intent share=new Intent(Intent.ACTION_SEND).setType("text/plain");
        share.putExtra(Intent.EXTRA_TEXT,text);
        Intent chooser=Intent.createChooser(share,call.getString("title","Feedback"));
        chooser.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS,new android.content.ComponentName[]{
            new android.content.ComponentName(getContext(),MainActivity.class)});
        try { getActivity().startActivity(chooser); call.resolve(); }
        catch (android.content.ActivityNotFoundException ex) { call.reject("No share handler"); }
    }
    @PluginMethod public void choose(PluginCall call) {
        Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        picker.addCategory(Intent.CATEGORY_OPENABLE);
        picker.setType("*/*");
        startActivityForResult(call, picker, "picked");
    }
    @ActivityCallback private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null)
            receive(result.getData().getData());
        call.resolve();
    }
    @Override protected void handleOnNewIntent(Intent intent) {
        if (intent == null) return;
        if (Intent.ACTION_VIEW.equals(intent.getAction())) receive(intent.getData());
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            Object stream = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            ClipData clip = intent.getClipData();
            Uri uri = stream instanceof Uri ? (Uri) stream :
                    clip != null && clip.getItemCount() > 0 ? clip.getItemAt(0).getUri() : null;
            receive(uri);
        }
    }
    private String name(Uri uri) {
        if ("file".equals(uri.getScheme())) return uri.getLastPathSegment();
        try (Cursor c=getContext().getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) return c.getString(0);
        } catch (RuntimeException ignored) { }
        return "";
    }
    private void receive(Uri uri) {
        long id=latest.incrementAndGet();
        JSObject start=new JSObject();
        start.put("id",id);
        notifyListeners("documentStarted",start,true);
        final Uri supplied = uri;
        io.execute(() -> {
            Uri document = supplied;
            if (latest.get()!=id) return;
            JSObject payload=new JSObject();
            payload.put("id",id);
            try {
                if (document == null) throw new IOException("No document URI.");
                if ("file".equals(document.getScheme())) {
                    if (document.getPath() == null || document.getAuthority() != null && !document.getAuthority().isEmpty())
                        throw new IOException("Invalid file URI.");
                    File path = new File(document.getPath()).getCanonicalFile();
                    File downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS).getCanonicalFile();
                    if (!path.getPath().startsWith(downloads.getPath() + File.separator) || !path.isFile())
                        throw new IOException("Choose the document from Files.");
                    document = Uri.fromFile(path);
                } else if (!"content".equals(document.getScheme()) ||
                    (getContext().getPackageName()+".fileprovider").equals(document.getAuthority()))
                    throw new IOException("Choose the document from Files.");
                try (InputStream in=getContext().getContentResolver().openInputStream(document)) {
                    if (in==null) throw new IOException("File is unavailable.");
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                    byte[] chunk=new byte[16384];
                    int count;
                    while ((count=in.read(chunk))!=-1) {
                        if (latest.get()!=id) return;
                        if (bytes.size()+count>LIMIT) throw new IOException("File exceeds 4 MiB.");
                        bytes.write(chunk,0,count);
                    }
                    payload.put("name",name(document));
                    payload.put("bytes",Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP));
                }
            } catch (Exception ex) {
                payload.put("error",ex instanceof IOException && "File exceeds 4 MiB.".equals(ex.getMessage())
                    ? "File exceeds 4 MiB." : "Unable to read document. Open it again from Files.");
            }
            if (latest.get()==id) getActivity().runOnUiThread(() -> {
                if (latest.get()==id) notifyListeners("document",payload,true);
            });
        });
    }
    @Override protected void handleOnDestroy() { latest.incrementAndGet(); io.shutdownNow(); }
}
