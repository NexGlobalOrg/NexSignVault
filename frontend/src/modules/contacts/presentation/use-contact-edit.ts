import { useState } from "react";

import type { Contact } from "@nexsignvault/validation/contacts";

import { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Keeps the single active contact editor and its values across list changes.
 *
 * @remarks
 * Starting another edit replaces the values; closing an editor retains them.
 *
 * @returns Editor state and callbacks shared by the contact cards.
 *
 */
export function useContactEdit() {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Contact | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const action = usePendingAction();

  /**
   * Selects a contact and initializes its editable fields.
   *
   * @remarks
   * Only one contact can be edited at a time.
   *
   * @param item - Contact supplying the initial field values.
   *
   * @returns Nothing; editor state is updated.
   *
   */
  function startEditing(item: Contact): void {
    setEditingId(item.id);
    setEditingItem(item);
    setName(item.name);
    setEmail(item.email);
    setCompany(item.company);
  }
  return {
    editingId,
    editingItem,
    setEditingId,
    name,
    setName,
    email,
    setEmail,
    company,
    setCompany,
    startEditing,
    action,
  };
}

/**
 * Shared contact editor state and field callbacks.
 *
 * @remarks
 * The collection retains this state even when a filtered item is absent.
 *
 */
export type ContactEditState = ReturnType<typeof useContactEdit>;
