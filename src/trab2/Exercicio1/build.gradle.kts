plugins {
    java
}

group = "pt.isel.si"
version = "1.0"

repositories {
    mavenCentral()
}

dependencies {
    // Bouncy Castle: bcrypt (OpenBSDBCrypt) e Argon2id (Argon2BytesGenerator).
    // MD5 e SHA-256 vêm da própria JCA (java.security).
    implementation("org.bouncycastle:bcprov-jdk18on:1.86")
}

tasks.withType<JavaCompile>().configureEach {
    options.encoding = "UTF-8"
    options.release = 21 // requer JDK 21 ou superior
}