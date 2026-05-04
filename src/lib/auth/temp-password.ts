import crypto from "node:crypto";

const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const lowercase = "abcdefghijkmnopqrstuvwxyz";
const digits = "23456789";
const symbols = "!@#$%^&*";
const allCharacters = `${uppercase}${lowercase}${digits}${symbols}`;

function randomFrom(characters: string): string {
  return characters[crypto.randomInt(characters.length)];
}

export function generateTemporaryPassword(length = 20): string {
  const required = [randomFrom(uppercase), randomFrom(lowercase), randomFrom(digits), randomFrom(symbols)];
  const remaining = Array.from({ length: Math.max(length, 18) - required.length }, () => randomFrom(allCharacters));
  const characters = [...required, ...remaining];

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = crypto.randomInt(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }

  return characters.join("");
}
