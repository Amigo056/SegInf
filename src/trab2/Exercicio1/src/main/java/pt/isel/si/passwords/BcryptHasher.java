package pt.isel.si.passwords;

import org.bouncycastle.crypto.generators.OpenBSDBCrypt;

// bcrypt, usando a biblioteca Bouncy Castle.
// A biblioteca gera e interpreta o valor armazenado, incluindo o salt e o custo.
//
// Valor armazenado:  $2b$<custo>$<22 caracteres de salt><31 caracteres de hash>
// O custo é o log2 do número de rondas: cada +1 duplica o trabalho.
public final class BcryptHasher implements PasswordHasher {

    private final int cost;

    public BcryptHasher(int cost) {
        if (cost < 4 || cost > 31) {
            throw new IllegalArgumentException("cost deve estar entre 4 e 31");
        }
        this.cost = cost;
    }

    @Override
    public String id() {
        return "bcrypt-" + cost;
    }

    @Override
    public String hash(char[] password) {
        byte[] salt = Codec.randomSalt(16); // o bcrypt usa sempre 128 bits de salt
        return OpenBSDBCrypt.generate("2b", password, salt, cost);
    }

    @Override
    public boolean verify(char[] password, String stored) {
        return OpenBSDBCrypt.checkPassword(stored, password);
    }
}
