import { createAppStore } from './store';
import { contactsAdapter } from './contactsSlice';
import { changeFilter } from './filterSlice';
import { addContact, deleteContact, fetchContacts } from './operations';
import {
  selectContactById,
  selectContacts,
  selectError,
  selectIsLoading,
  selectVisibleContacts,
} from './selectors';

const API_URL = 'https://test.mockapi.io/api/v1';

const first = { id: '1', name: 'Олена Коваль', phone: '+380 11 111 11 11' };
const second = { id: '2', name: 'Іван Петренко', phone: '+380 22 222 22 22' };

const contactsState = contacts =>
  contactsAdapter.setAll(
    contactsAdapter.getInitialState({ isLoading: false, error: null }),
    contacts
  );

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
});

beforeEach(() => {
  process.env.REACT_APP_API_URL = API_URL;
  global.fetch = jest.fn();
});

afterEach(() => {
  delete global.fetch;
});

describe('contacts state', () => {
  it('has the required initial shape', () => {
    expect(createAppStore().getState()).toEqual({
      contacts: { ids: [], entities: {}, isLoading: false, error: null },
      filter: '',
    });
  });

  it('fetches contacts and drops malformed items from the backend', async () => {
    fetch.mockResolvedValueOnce(
      jsonResponse([first, { id: '3', name: '' }, null, second])
    );
    const store = createAppStore();

    const promise = store.dispatch(fetchContacts());
    expect(selectIsLoading(store.getState())).toBe(true);
    await promise;

    expect(fetch).toHaveBeenCalledWith(
      `${API_URL}/contacts`,
      expect.objectContaining({ method: 'GET' })
    );
    expect(store.getState().contacts).toEqual({
      ids: ['2', '1'],
      entities: { 1: first, 2: second },
      isLoading: false,
      error: null,
    });
  });

  it('adds a contact with POST', async () => {
    fetch.mockResolvedValueOnce(jsonResponse(second, 201));
    const store = createAppStore({
      contacts: contactsState([first]),
    });

    await store.dispatch(addContact({ name: second.name, phone: second.phone }));

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe(`${API_URL}/contacts`);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({
      name: second.name,
      phone: second.phone,
    });
    expect(selectContacts(store.getState())).toEqual([second, first]);
  });

  it('deletes a contact with DELETE', async () => {
    fetch.mockResolvedValueOnce(jsonResponse(first));
    const store = createAppStore({
      contacts: contactsState([first, second]),
    });

    await store.dispatch(deleteContact(first.id));

    expect(fetch).toHaveBeenCalledWith(
      `${API_URL}/contacts/1`,
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(store.getState().contacts.ids).toEqual(['2']);
    expect(selectContactById(store.getState(), '1')).toBeUndefined();
  });

  it('stores a readable error and keeps items when a request fails', async () => {
    fetch.mockResolvedValueOnce(jsonResponse({}, 404));
    const store = createAppStore({
      contacts: contactsState([first]),
    });

    await store.dispatch(deleteContact('missing'));

    expect(selectError(store.getState())).toBe('Контакт не знайдено.');
    expect(selectIsLoading(store.getState())).toBe(false);
    expect(selectContacts(store.getState())).toEqual([first]);
  });

  it('does not retry POST, so a contact is never created twice', async () => {
    fetch.mockResolvedValue(jsonResponse({}, 500));
    const store = createAppStore();

    await store.dispatch(addContact({ name: 'A', phone: '123456' }));

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(selectError(store.getState())).toBe(
      'Помилка сервера. Спробуйте пізніше.'
    );
  });

  it('retries GET after a network error and then succeeds', async () => {
    fetch
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse([first]));
    const store = createAppStore();

    await store.dispatch(fetchContacts());

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(selectContacts(store.getState())).toEqual([first]);
    expect(selectError(store.getState())).toBeNull();
  });

  it('ignores a second request while one is in progress', async () => {
    fetch.mockResolvedValue(jsonResponse([first]));
    const store = createAppStore();

    await Promise.all([
      store.dispatch(fetchContacts()),
      store.dispatch(fetchContacts()),
    ]);

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reports a missing API URL instead of calling fetch', async () => {
    delete process.env.REACT_APP_API_URL;
    const store = createAppStore();

    await store.dispatch(fetchContacts());

    expect(fetch).not.toHaveBeenCalled();
    expect(selectError(store.getState())).toMatch(/REACT_APP_API_URL/);
  });

  it('keeps contacts sorted by name regardless of server order', async () => {
    const third = { id: '3', name: 'Андрій Шевчук', phone: '+380 33 333 33 33' };
    fetch.mockResolvedValueOnce(jsonResponse([first, second, third]));
    const store = createAppStore();

    await store.dispatch(fetchContacts());

    expect(store.getState().contacts.ids).toEqual(['3', '2', '1']);
    expect(store.getState().contacts.entities['3']).toEqual(third);
  });

  it('filters visible contacts by name', () => {
    const store = createAppStore({
      contacts: contactsState([first, second]),
    });

    store.dispatch(changeFilter('  коваль '));

    expect(store.getState().filter).toBe('  коваль ');
    expect(selectVisibleContacts(store.getState())).toEqual([first]);
  });
});
