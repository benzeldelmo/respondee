from .store import Store, Txn


class InsufficientTokens(Exception):
    pass


def credit(store: Store, user_id: str, amount: int, kind: str, note: str) -> None:
    store.users[user_id].balance += amount
    store.txns.append(Txn(user_id, amount, kind, note))


# Launch grant: the first 10 students who finish their background questions get 50 tokens, then 20.
FIRST_GRANT = 50
LATER_GRANT = 20
FIRST_COUNT = 10
GRANT_KIND = "welcome_grant"


def welcome_grant_amount(store: Store) -> int:
    granted = len({t.user_id for t in store.txns if t.kind == GRANT_KIND})
    return FIRST_GRANT if granted < FIRST_COUNT else LATER_GRANT


def debit(store: Store, user_id: str, amount: int, kind: str, note: str) -> None:
    user = store.users[user_id]
    if user.balance < amount:
        raise InsufficientTokens(f"Not enough tokens: need {amount}, have {user.balance}")
    user.balance -= amount
    store.txns.append(Txn(user_id, -amount, kind, note))
