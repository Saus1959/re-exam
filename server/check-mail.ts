import { getTransporter, sendVerificationCode } from "./lib/mail.ts";

await getTransporter().verify();
await sendVerificationCode("kenan.e0099@gmail.com", "111111");
