package pt.isel.si.passwords;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Analisa um extrato (fuga) da base de dados de utilizadores sem recuperar nenhuma password:
// apenas compara os valores armazenados entre si.
//
// Formato dos ficheiros: uma linha de cabeçalho "username;stored" e depois uma linha por
// utilizador. As linhas começadas por '#' são comentários.
public final class LeakAnalyzer {

    public record Entry(String username, String stored) { }

    public static List<Entry> load(Path file) throws IOException {
        List<Entry> out = new ArrayList<>();
        boolean header = true;
        for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
            if (line.isBlank() || line.startsWith("#")) {
                continue;
            }
            if (header) {
                header = false;
                continue;
            }
            int sep = line.indexOf(';');
            out.add(new Entry(line.substring(0, sep), line.substring(sep + 1)));
        }
        return out;
    }

    // Agrupa os utilizadores cujo valor armazenado é exatamente igual.
    // Devolve um mapa valor armazenado -> utilizadores, apenas com os grupos de 2 ou mais.
    public static Map<String, List<String>> identicalHashGroups(List<Entry> entries) {
        Map<String, List<String>> all = new LinkedHashMap<>();
        for (Entry e : entries) {
            all.computeIfAbsent(e.stored(), k -> new ArrayList<>()).add(e.username());
        }
        all.values().removeIf(users -> users.size() < 2);
        return all;
    }

    public static void main(String[] args) throws IOException {
        if (args.length != 1) {
            System.err.println("uso: LeakAnalyzer <ficheiro.csv>");
            System.exit(1);
        }
        List<Entry> entries = load(Path.of(args[0]));
        System.out.println("Contas no extrato: " + entries.size());
        System.out.println("\n== Grupos com valor armazenado idêntico ==");
        Map<String, List<String>> groups = identicalHashGroups(entries);
        if (groups.isEmpty()) {
            System.out.println("  (nenhum)");
        }
        groups.forEach((stored, users) -> System.out.printf("  %d contas: %s%n", users.size(), users));
    }
}
