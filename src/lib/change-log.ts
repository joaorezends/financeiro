import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { type Changes, changeLogs, users } from "@/db/schema";
import type { Db } from "@/lib/db";
import { formatAmount } from "@/lib/money";

type Value = string | null;
type Field = { label: string; format?: (value: string) => string };

/**
 * Campos acompanhados de cada cadastro, com a forma de exibi-los no histórico.
 * Para acompanhar outro campo, basta incluí-lo aqui: o TypeScript passa a
 * exigir o valor dele em toda chamada de `recordChange()`.
 */
const TRACKED_FIELDS = {
  budget: {
    amount: { label: "Valor", format: formatAmount },
  },
} satisfies Record<(typeof changeLogs.entityType.enumValues)[number], Record<string, Field>>;

type EntityType = keyof typeof TRACKED_FIELDS;
type Snapshot<E extends EntityType> = Record<keyof (typeof TRACKED_FIELDS)[E], Value>;

/** Campos que mudaram. Na criação (`before` nulo), os que nasceram preenchidos. */
export function diffFields(
  fields: string[],
  before: Record<string, Value> | null,
  after: Record<string, Value>,
): Changes {
  return Object.fromEntries(
    fields
      .map((field) => [field, { from: before?.[field] ?? null, to: after[field] }] as const)
      .filter(([, { from, to }]) => from !== to),
  );
}

/**
 * Registra a criação (`before` nulo) ou a alteração de um cadastro; se nada
 * mudou, não grava. Receba em `tx` a mesma transação que altera o dado, com a
 * linha lida por `for update`, para que o valor anterior seja o que foi trocado.
 */
export async function recordChange<E extends EntityType>(
  tx: Db,
  {
    entityType,
    entityId,
    userId,
    before,
    after,
  }: {
    entityType: E;
    entityId: string;
    userId: string;
    before: Snapshot<E> | null;
    after: Snapshot<E>;
  },
): Promise<void> {
  const changes = diffFields(Object.keys(TRACKED_FIELDS[entityType]), before, after);
  if (Object.keys(changes).length === 0) return;
  await tx
    .insert(changeLogs)
    .values({ entityType, entityId, userId, action: before ? "update" : "create", changes });
}

const brazilianDateTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

/** Prepara os campos para exibição, na ordem em que foram declarados. */
function describeChanges(entityType: EntityType, changes: Changes) {
  const fields: Record<string, Field> = TRACKED_FIELDS[entityType];
  const known = Object.keys(fields).filter((name) => name in changes);
  // Campo que deixou de ser acompanhado continua visível, como foi gravado.
  const unknown = Object.keys(changes).filter((name) => !known.includes(name));
  return [...known, ...unknown].map((name) => {
    const field: Field = known.includes(name) ? fields[name] : { label: name };
    const show = (value: Value) =>
      value === null ? null : field.format ? field.format(value) : value;
    return { label: field.label, from: show(changes[name].from), to: show(changes[name].to) };
  });
}

/** Histórico de um cadastro, do registro mais recente para o mais antigo. */
export async function listChanges(db: Db, entityType: EntityType, entityId: string) {
  const rows = await db
    .select({
      id: changeLogs.id,
      action: changeLogs.action,
      changes: changeLogs.changes,
      createdAt: changeLogs.createdAt,
      createdBy: users.email,
    })
    .from(changeLogs)
    .innerJoin(users, eq(users.id, changeLogs.userId))
    .where(and(eq(changeLogs.entityType, entityType), eq(changeLogs.entityId, entityId)))
    .orderBy(desc(changeLogs.createdAt), desc(changeLogs.id));
  return rows.map(({ changes, createdAt, ...row }) => ({
    ...row,
    createdAt: brazilianDateTime.format(createdAt),
    changes: describeChanges(entityType, changes),
  }));
}

export type ChangeEntry = Awaited<ReturnType<typeof listChanges>>[number];
