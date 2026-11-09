from .store import Store, Txn


class InsufficientTokens(Exception):
    pass


def credit(store: Store, user_id: str, amount: int, kind: str, note: str) -> None:
    store.users[user_id].balance += amount
    store.txns.append(Txn(user_id, amount, kind, note))


def debit(store: Store, user_id: str, amount: int, kind: str, note: str) -> None:
    user = store.users[user_id]
    if user.balance < amount:
        raise InsufficientTokens(f"Not enough tokens: need {amount}, have {user.balance}")
    user.balance -= amount
    store.txns.append(Txn(user_id, -amount, kind, note))
