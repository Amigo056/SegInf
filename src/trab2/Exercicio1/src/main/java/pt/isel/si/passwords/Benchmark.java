package pt.isel.si.passwords;

import java.util.Arrays;
import java.util.List;

// Mede o tempo de uma verificação de password (verify) para cada esquema e configuração.
//
// A saída é CSV (separador ';') para poder ser importada numa folha de cálculo.
// Feche outras aplicações pesadas durante a medição e registe o CPU da máquina.
// As configurações Argon2id só funcionam depois de implementado Argon2Hasher.verify.
public final class Benchmark {

    private static final char[] PASSWORD = "cavalo-correto-bateria-agrafo".toCharArray();
    private static final long WARMUP_MS = 300;           // duração do aquecimento (JIT)
    private static final int SAMPLES = 11;               // número de chamadas medidas

    public static void main(String[] args) {
        List<PasswordHasher> hashers = List.of(
                new Md5Hasher(),
                new SaltedSha256Hasher(),
                new BcryptHasher(10),
                new BcryptHasher(12),
                new BcryptHasher(14),
                new Argon2Hasher(19_456, 2, 1),
                new Argon2Hasher(65_536, 3, 1),
                new Argon2Hasher(262_144, 3, 1));

        System.out.println("esquema;mediana_verify_ms;verificacoes_por_segundo;tamanho_armazenado");
        for (PasswordHasher h : hashers) {
            String stored = h.hash(PASSWORD);
            if (!h.verify(PASSWORD, stored)) {
                throw new IllegalStateException(h.id() + ": verify falhou para a password correta");
            }
            double ms = medianVerifyMillis(h, stored);
            System.out.printf("%s;%.6f;%.0f;%d%n", h.id(), ms, 1000.0 / ms, stored.length());
        }
    }

    // Mediana (em ms) do tempo de uma chamada a verify.
    static double medianVerifyMillis(PasswordHasher h, String stored) {
        // 1. aquecimento: chamar verify durante cerca de WARMUP_MS (pelo menos uma vez)
        long warmupEnd = System.nanoTime() + WARMUP_MS * 1_000_000;
        do {
            h.verify(PASSWORD, stored);
        } while (System.nanoTime() < warmupEnd);

        // 2. medir cada uma das chamadas
        double[] times = new double[SAMPLES];
        for (int i = 0; i < SAMPLES; i++) {
            long start = System.nanoTime();
            h.verify(PASSWORD, stored);
            times[i] = (System.nanoTime() - start) / 1e6;
        }

        // 3. mediana
        Arrays.sort(times);
        return times[SAMPLES / 2];
    }
}