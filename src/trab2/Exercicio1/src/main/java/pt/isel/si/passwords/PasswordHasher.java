package pt.isel.si.passwords;

// Representa um método de armazenamento de passwords.
//
// hash(password) transforma a password no valor que fica guardado na base de dados.
// Esse valor inclui tudo o que é preciso para a verificar mais tarde: o algoritmo,
// os parâmetros (custo, memória, ...) e o salt, quando existem.
//
// verify(password, stored) indica se a password corresponde ao valor guardado.
//
// As passwords são passadas como char[] (e não String) para poderem ser apagadas
// da memória depois de usadas.
public interface PasswordHasher {

    // Nome curto do esquema e dos parâmetros, por exemplo "md5" ou "bcrypt-12".
    String id();

    String hash(char[] password);

    boolean verify(char[] password, String stored);
}
