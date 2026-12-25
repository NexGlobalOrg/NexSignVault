import type { Contact } from "@nexsignvault/validation/contacts";

/**
 * Active contacts matching the recipient addresses in the envelope showcase.
 *
 * @remarks
 * These records make contact selection demonstrable without replacing
 * workspace data already saved by the user.
 *
 */
export const demoContactFixtures: readonly Contact[] = [
  {
    id: "c04f906a-e75b-4d38-905c-878d3a18fa01",
    name: "Mariana Costa",
    email: "mariana.costa@example.test",
    company: "Acme Ltda.",
    status: "active",
    createdAt: "2025-01-08T10:00:00.000Z",
    updatedAt: "2025-01-08T10:48:00.000Z",
  },
  {
    id: "c04f906a-e75b-4d38-905c-878d3a18fa02",
    name: "Rafael Mendes",
    email: "rafael.mendes@example.test",
    company: "NexTech",
    status: "active",
    createdAt: "2025-01-08T09:00:00.000Z",
    updatedAt: "2025-01-08T09:50:00.000Z",
  },
  {
    id: "c04f906a-e75b-4d38-905c-878d3a18fa03",
    name: "Ana Oliveira",
    email: "ana.oliveira@example.test",
    company: "Ponto Norte",
    status: "active",
    createdAt: "2025-01-08T07:00:00.000Z",
    updatedAt: "2025-01-08T09:14:00.000Z",
  },
  {
    id: "c04f906a-e75b-4d38-905c-878d3a18fa04",
    name: "Lucas Ferreira",
    email: "lucas.ferreira@example.test",
    company: "Supply Co.",
    status: "active",
    createdAt: "2025-01-07T16:00:00.000Z",
    updatedAt: "2025-01-07T16:42:00.000Z",
  },
  {
    id: "c04f906a-e75b-4d38-905c-878d3a18fa05",
    name: "Beatriz Lima",
    email: "beatriz.lima@example.test",
    company: "Regional Services",
    status: "active",
    createdAt: "2025-01-07T13:00:00.000Z",
    updatedAt: "2025-01-07T14:08:00.000Z",
  },
];
