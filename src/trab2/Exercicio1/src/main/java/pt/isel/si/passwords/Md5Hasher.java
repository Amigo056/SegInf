package pt.isel.si.passwords;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;

// Esquema legado: MD5 da password, sem salt. Não deve ser usado em sistemas reais.
//
// Valor armazenado:  {MD5}<hex(MD5(password))>
public final class Md5Hasher implements PasswordHasher {

    public static final String PREFIX = "{MD5}";

    @Override
    public String id() {
        return "md5";
    }

    @Override
    public String hash(char[] password) {
        byte[] in = Codec.utf8(password);
        try {
            byte[] digest = MessageDigest.getInstance("MD5").digest(in);
            return PREFIX + Codec.hex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        } finally {
            Arrays.fill(in, (byte) 0);
        }
    }

    @Override
    public boolean verify(char[] password, String stored) {
        // Sem salt, basta recalcular e comparar.
        byte[] expected = stored.getBytes(StandardCharsets.US_ASCII);
        byte[] actual = hash(password).getBytes(StandardCharsets.US_ASCII);
        // MessageDigest.isEqual compara em tempo constante.
        return MessageDigest.isEqual(expected, actual);
    }
}
