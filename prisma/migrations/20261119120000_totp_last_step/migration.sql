-- Anti-replay TOTP: dènye step (timestamp / 30 s) ki te aksepte pou chak itilizatè.
ALTER TABLE "User" ADD COLUMN "totpLastStep" INTEGER;
