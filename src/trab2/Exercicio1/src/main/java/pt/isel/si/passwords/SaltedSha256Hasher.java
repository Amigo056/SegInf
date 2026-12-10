package pt.isel.si.passwords;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;

// SHA-256 com um salt aleatório por password (uma única aplicação da função de hash).
//
// Valor armazenado:  {SSHA256}<base64(salt)>$<base64(SHA-256(salt || password))>
public final class SaltedSha256Hasher implements PasswordHasher {

    public static final String PREFIX = "{SSHA256}";
    private static final int SALT_LEN = 16; // 128 bits

    @Override
    public String id() {
        return "sha256-salt";
    }

    // Calcula SHA-256(salt || password).
    static byte[] digest(byte[] salt, char[] password) {
        byte[] pw = Codec.utf8(password);
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update(salt);
            md.update(pw);
            return md.digest();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        } finally {
            Arrays.fill(pw, (byte) 0);
        }
    }

    @Override
    public String hash(char[] password) {
        byte[] salt = Codec.randomSalt(SALT_LEN);
        return PREFIX + Codec.b64(salt) + "$" + Codec.b64(digest(salt, password));
    }

    @Override
    public boolean verify(char[] password, String stored) {
        if (!stored.startsWith(PREFIX)) {
            return false;
        }
        String[] parts = stored.substring(PREFIX.length()).split("\\$");
        if (parts.length != 2) {
            return false;
        }
        byte[] salt = Codec.unb64(parts[0]);
        byte[] expected = Codec.unb64(parts[1]);
        // Recalcula com o salt que estava guardado e compara em tempo constante.
        return MessageDigest.isEqual(expected, digest(salt, password));
    }
}
