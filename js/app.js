let currentUser = null;

function getUserId() {
  if (!currentUser) return null;
  return currentUser.uid;
}
