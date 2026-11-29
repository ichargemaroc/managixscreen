package app.screenflow.player;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "DeviceVault")
public class DeviceVaultPlugin extends Plugin {
  private static final String ALIAS = "screenflow_device_identity";
  // Keystore work can be slow on TV boxes; keep it off Capacitor's shared plugin thread.
  private final ExecutorService worker = Executors.newSingleThreadExecutor();
  @Override protected void handleOnDestroy() { worker.shutdown(); }
  // Answers immediately so the player can tell a stalled bridge from slow Keystore work.
  @PluginMethod public void ping(PluginCall call) { call.resolve(); }
  // Some Android 11 TV boxes ship a broken Keymaster: try AES-256, then AES-128,
  // then an app-private random key (no-backup sandbox) so first pairing never blocks.
  private SecretKey keystoreKey(int size) throws Exception {
    KeyStore store = KeyStore.getInstance("AndroidKeyStore"); store.load(null);
    if (store.containsAlias(ALIAS) && !(store.getKey(ALIAS, null) instanceof SecretKey)) store.deleteEntry(ALIAS);
    if (!store.containsAlias(ALIAS) && size > 0) {
      KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
      gen.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(size).setUserAuthenticationRequired(false).setRandomizedEncryptionRequired(true).build());
      gen.generateKey();
    }
    SecretKey k = (SecretKey) store.getKey(ALIAS, null);
    if (k == null) throw new IllegalStateException("no key");
    return k;
  }
  private void dropKeystoreKey() { try { KeyStore s = KeyStore.getInstance("AndroidKeyStore"); s.load(null); s.deleteEntry(ALIAS); } catch (Exception ignored) {} }
  private java.io.File softKeyFile() { return new java.io.File(getContext().getNoBackupFilesDir(), ALIAS + ".key"); }
  private SecretKey softKey(boolean create) throws Exception {
    java.io.File f = softKeyFile();
    if (f.exists()) { byte[] b = new byte[32]; try (java.io.FileInputStream in = new java.io.FileInputStream(f)) { if (in.read(b) != 32) throw new IllegalStateException("short key"); } return new javax.crypto.spec.SecretKeySpec(b, "AES"); }
    if (!create) throw new IllegalStateException("no soft key");
    byte[] b = new byte[32]; new java.security.SecureRandom().nextBytes(b);
    try (java.io.FileOutputStream out = new java.io.FileOutputStream(f)) { out.write(b); out.getFD().sync(); }
    return new javax.crypto.spec.SecretKeySpec(b, "AES");
  }
  private SecretKey key() throws Exception {
    var prefs = getContext().getSharedPreferences(ALIAS, Context.MODE_PRIVATE);
    return "sw".equals(prefs.getString("mode", "ks")) ? softKey(false) : keystoreKey(256);
  }
  @PluginMethod public void write(PluginCall call) { worker.execute(() -> writeNow(call)); }
  private Cipher encryptor(SecretKey k) throws Exception { Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.ENCRYPT_MODE, k); return c; }
  private void writeNow(PluginCall call) {
    try {
      String value = call.getString("value"); if (value == null) { call.reject("Missing value"); return; }
      var prefs = getContext().getSharedPreferences(ALIAS, Context.MODE_PRIVATE);
      boolean paired = prefs.contains("cipher");
      String mode = prefs.getString("mode", "ks");
      Cipher cipher = null;
      byte[] data = value.getBytes(StandardCharsets.UTF_8);
      byte[] encryptedBytes = null;
      if (paired) {
        // Paired identity: keep its key; never rebuild it.
        cipher = encryptor(key()); encryptedBytes = cipher.doFinal(data);
      } else {
        int[] sizes = {256, 128};
        for (int size : sizes) {
          try { dropKeystoreKey(); cipher = encryptor(keystoreKey(size)); encryptedBytes = cipher.doFinal(data); mode = "ks"; break; }
          catch (Exception ignored) { cipher = null; encryptedBytes = null; }
        }
        if (encryptedBytes == null) { dropKeystoreKey(); cipher = encryptor(softKey(true)); encryptedBytes = cipher.doFinal(data); mode = "sw"; }
      }
      String encrypted = Base64.encodeToString(encryptedBytes, Base64.NO_WRAP);
      String iv = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP);
      boolean committed = prefs.edit().putString("cipher", encrypted).putString("iv", iv).putString("mode", mode).commit();
      if (!committed) { call.reject("Secure storage unavailable", "VAULT_WRITE_FAILED"); return; } call.resolve();
    } catch (Exception e) { call.reject("Secure storage unavailable", "VAULT_WRITE_FAILED"); }
  }
  @PluginMethod public void read(PluginCall call) { worker.execute(() -> readNow(call)); }
  private void readNow(PluginCall call) {
    try {
      var prefs = getContext().getSharedPreferences(ALIAS, Context.MODE_PRIVATE);
      String encrypted = prefs.getString("cipher", null), iv = prefs.getString("iv", null);
      JSObject result = new JSObject();
      if ((encrypted == null) != (iv == null)) {
        call.reject("Secure storage incomplete", "VAULT_INCOMPLETE"); return;
      }
      if (encrypted != null && iv != null) {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        result.put("value", new String(cipher.doFinal(Base64.decode(encrypted, Base64.NO_WRAP)), StandardCharsets.UTF_8));
      }
      call.resolve(result);
    } catch (Exception e) { call.reject("Secure storage unavailable", "VAULT_READ_FAILED"); }
  }
  @PluginMethod public void clear(PluginCall call) { worker.execute(() -> clearNow(call)); }
  private void clearNow(PluginCall call) {
    boolean committed = getContext().getSharedPreferences(ALIAS, Context.MODE_PRIVATE).edit().clear().commit();
    if (!committed) { call.reject("Secure storage unavailable", "VAULT_CLEAR_FAILED"); return; }
    call.resolve();
  }
}