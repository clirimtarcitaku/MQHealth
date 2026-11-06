// No look-alike characters (0/O, 1/l/I) so the password survives being read aloud.
const PASSWORD_ALPHABET =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

export function generateTemporaryPassword(length = 12): string {
    const values = crypto.getRandomValues(new Uint32Array(length));

    return Array.from(values, (value) =>
        PASSWORD_ALPHABET[value % PASSWORD_ALPHABET.length]
    ).join("");
}
