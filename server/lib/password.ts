/** bcrypt ignores everything after 72 bytes. */
export const isValidPassword = (p: string) => p.length >= 8 && new TextEncoder().encode(p).length <= 72;
