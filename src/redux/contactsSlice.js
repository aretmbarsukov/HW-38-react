import { createEntityAdapter, createSlice, isAnyOf } from '@reduxjs/toolkit';
import { addContact, deleteContact, fetchContacts } from './operations';

// Normalized storage: { ids: [...], entities: { [id]: contact } }, ids sorted by name.
export const contactsAdapter = createEntityAdapter({
  sortComparer: (a, b) => a.name.localeCompare(b.name, 'uk'),
});

const operations = [fetchContacts, addContact, deleteContact];

const contactsSlice = createSlice({
  name: 'contacts',
  initialState: contactsAdapter.getInitialState({
    isLoading: false,
    error: null,
  }),
  extraReducers: builder => {
    builder
      .addCase(fetchContacts.fulfilled, contactsAdapter.setAll)
      .addCase(addContact.fulfilled, contactsAdapter.addOne)
      .addCase(deleteContact.fulfilled, contactsAdapter.removeOne)
      .addMatcher(isAnyOf(...operations.map(op => op.pending)), state => {
        state.isLoading = true;
        state.error = null;
      })
      .addMatcher(isAnyOf(...operations.map(op => op.fulfilled)), state => {
        state.isLoading = false;
      })
      .addMatcher(
        isAnyOf(...operations.map(op => op.rejected)),
        (state, action) => {
          state.isLoading = false;
          state.error = action.payload ?? action.error.message;
        }
      );
  },
});

export const contactsReducer = contactsSlice.reducer;
