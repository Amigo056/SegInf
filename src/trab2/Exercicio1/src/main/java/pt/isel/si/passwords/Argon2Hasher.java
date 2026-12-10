package pt.isel.si.passwords;

import org.bouncycastle.crypto.generators.Argon2BytesGenerator;
import org.bouncycastle.crypto.params.Argon2Parameters;

import java.security.MessageDigest;

// Argon2id, usando a biblioteca Bouncy Castle.
//
// Valor armazenado (formato PHC, comum a outras bibliotecas):
//   $argon2id$v=19$m=<memória em KiB>,t=<passagens>,p=<paralelismo>$<base64(salt)>$<base64(hash)>
//
// m: memória usada em cada cálculo; t: número de passagens sobre essa memória;
// p: número de linhas de cálculo em paralelo.
public final class Argon2Hasher implements PasswordHasher {

    public static final String PREFIX = "$argon2id$";
    private static final int SALT_LEN = 16;
    private static final int HASH_LEN = 32;

    private final int memoryKiB;
    private final int iterations;
    private final int parallelism;

    public Argon2Hasher(int memoryKiB, int iterations, int parallelism) {
        this.memoryKiB = memoryKiB;
        this.iterations = iterations;
        this.parallelism = parallelism;
    }

    @Override
    public String id() {
        return "argon2id-m" + memoryKiB + "-t" + iterations + "-p" + parallelism;
    }

    // Calcula o hash Argon2id da password com o salt e os parâmetros indicados.
    static byte[] derive(char[] password, byte[] salt, int m, int t, int p) {
        Argon2Parameters params = new Argon2Parameters.Builder(Argon2Parameters.ARGON2_id)
                .withVersion(Argon2Parameters.ARGON2_VERSION_13)
                .withSalt(salt)
                .withMemoryAsKB(m)
                .withIterations(t)
                .withParallelism(p)
                .build();
        Argon2BytesGenerator gen = new Argon2BytesGenerator();
        gen.init(params);
        byte[] out = new byte[HASH_LEN];
        gen.generateBytes(password, out);
        return out;
    }

    // Constrói o valor armazenado no formato PHC.
    static String encode(int m, int t, int p, byte[] salt, byte[] hash) {
        return PREFIX + "v=19$m=" + m + ",t=" + t + ",p=" + p
                + "$" + Codec.b64(salt) + "$" + Codec.b64(hash);
    }

    // Lê os parâmetros {m, t, p} de um valor armazenado.
    // O split por '$' dá: ["", "argon2id", "v=19", "m=..,t=..,p=..", salt, hash]
    static int[] paramsOf(String stored) {
        String[] parts = stored.split("\\$");
        int[] mtp = new int[3];
        for (String kv : parts[3].split(",")) {
            int v = Integer.parseInt(kv.substring(2));
            switch (kv.charAt(0)) {
                case 'm' -> mtp[0] = v;
                case 't' -> mtp[1] = v;
                case 'p' -> mtp[2] = v;
                default -> throw new IllegalArgumentException("parâmetro desconhecido: " + kv);
            }
        }
        return mtp;
    }

    @Override
    public String hash(char[] password) {
        byte[] salt = Codec.randomSalt(SALT_LEN);
        byte[] h = derive(password, salt, memoryKiB, iterations, parallelism);
        return encode(memoryKiB, iterations, parallelism, salt, h);
    }

    @Override
    public boolean verify(char[] password, String stored) {
        if (password == null || stored == null || !stored.startsWith(PREFIX)) {
            return false;
        }

        String[] parts = stored.split("\\$", -1);
        if (parts.length != 6 || !parts[2].equals("v=19")
                || !parts[3].matches("m=\\d+,t=\\d+,p=\\d+")) {
            return false;
        }

        try {
            int[] mtp = paramsOf(stored);
            byte[] salt = Codec.unb64(parts[4]);
            byte[] expected = Codec.unb64(parts[5]);
            if (salt.length == 0 || expected.length != HASH_LEN) {
                return false;
            }
            byte[] actual = derive(password, salt, mtp[0], mtp[1], mtp[2]);
            return MessageDigest.isEqual(expected, actual);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return false;
        }
    }
}
