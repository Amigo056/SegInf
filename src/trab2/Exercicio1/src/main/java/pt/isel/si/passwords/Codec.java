package pt.isel.si.passwords;

import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;

// Funções auxiliares usadas pelas várias implementações de PasswordHasher:
// geração de salts, codificação em base64 e hexadecimal, e conversão da password para bytes.
public final class Codec {

    private static final SecureRandom RNG = new SecureRandom();
    private static final Base64.Encoder B64 = Base64.getEncoder().withoutPadding();
    private static final Base64.Decoder B64D = Base64.getDecoder();

    private Codec() { }

    // Salt aleatório com n bytes, obtido de um gerador criptograficamente seguro.
    public static byte[] randomSalt(int n) {
        byte[] s = new byte[n];
        RNG.nextBytes(s);
        return s;
    }

    // Base64 sem o padding '=' no fim (como no formato PHC usado pelo Argon2id).
    public static String b64(byte[] data) {
        return B64.encodeToString(data);
    }

    public static byte[] unb64(String s) {
        return B64D.decode(s);
    }

    public static String hex(byte[] data) {
        return HexFormat.of().formatHex(data);
    }

    // Converte a password para bytes em UTF-8 sem criar uma String intermédia.
    public static byte[] utf8(char[] password) {
        ByteBuffer bb = StandardCharsets.UTF_8.encode(CharBuffer.wrap(password));
        byte[] out = new byte[bb.remaining()];
        bb.get(out);
        if (bb.hasArray()) {
            Arrays.fill(bb.array(), (byte) 0);
        }
        return out;
    }
}
