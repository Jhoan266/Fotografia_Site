import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { canPublishEditorial, isEditorialPublisher } from "../src/modules/editorial/access";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("un correo de la lista de publicadores puede publicar sin ser administrador", () => {
  const list = " Capitalstudios26@Gmail.com , otra@ejemplo.com ";
  assert.equal(isEditorialPublisher({ email: "capitalstudios26@gmail.com" }, list), true);
  assert.equal(isEditorialPublisher({ email: "CAPITALSTUDIOS26@GMAIL.COM" }, list), true);
  assert.equal(canPublishEditorial({ role: "CLIENT", email: "otra@ejemplo.com" }, list), true);
});

test("sin lista, o con otro correo, solo el administrador publica", () => {
  assert.equal(canPublishEditorial({ role: "ADMIN", email: "admin@ejemplo.com" }, ""), true);
  assert.equal(canPublishEditorial({ role: "CLIENT", email: "cliente@ejemplo.com" }, ""), false);
  assert.equal(canPublishEditorial({ role: "CLIENT", email: "cliente@ejemplo.com" }, "otra@ejemplo.com"), false);
  // Una lista vacía o con comas sueltas nunca coincide con un correo vacío ni parcial.
  assert.equal(isEditorialPublisher({ email: "" }, ",,"), false);
  assert.equal(isEditorialPublisher({ email: "cliente@ejemplo.com" }, "cliente@ejemplo.com.evil"), false);
  assert.equal(isEditorialPublisher({ email: "ejemplo.com" }, "cliente@ejemplo.com"), false);
});

test("el servidor aplica el permiso al publicar y solo el administrador gestiona diseñadores", () => {
  const actions = read("../src/modules/editorial/actions.ts");
  assert.match(actions, /input\.action !== "save" && !canPublishEditorial\(user\)/);
  assert.doesNotMatch(actions, /user\.role !== "ADMIN"/);
  assert.match(read("../src/modules/editorial/team.ts"), /requireRole\("ADMIN"\)/);
  const page = read("../src/app/[locale]/studio/(shell)/page.tsx");
  assert.match(page, /const owner = canPublishEditorial\(user\)/);
  assert.match(page, /user\.role === "ADMIN" && \(\s*<details/);
  assert.match(read("../.env.example"), /^EDITORIAL_PUBLISHERS=$/m);
});
