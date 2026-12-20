import { createSelector } from '@reduxjs/toolkit';
import { contactsAdapter } from './contactsSlice';

export const {
  selectAll: selectContacts,
  selectById: selectContactById,
  selectIds: selectContactIds,
  selectTotal: selectContactsTotal,
} = contactsAdapter.getSelectors(state => state.contacts);

export const selectIsLoading = state => state.contacts.isLoading;
export const selectError = state => state.contacts.error;
export const selectFilter = state => state.filter;

export const selectVisibleContacts = createSelector(
  [selectContacts, selectFilter],
  (contacts, filter) => {
    const normalizedFilter = filter.trim().toLocaleLowerCase();
    if (!normalizedFilter) return contacts;

    return contacts.filter(contact =>
      contact.name.toLocaleLowerCase().includes(normalizedFilter)
    );
  }
);
