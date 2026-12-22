export function buildMongoUri(env: Record<string, unknown>): string {
  const required = (key: string) => {
    const value = env[key];
    if (typeof value !== 'string' || !value.trim())
      throw new Error('Не задана переменная ' + key);
    return value;
  };
  const host = required('MONGO_HOST');
  const port = Number(required('MONGO_PORT'));
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('Некорректный MONGO_PORT');
  const name = required('MONGO_DATABASE');
  const user = encodeURIComponent(required('MONGO_USER'));
  const password = encodeURIComponent(required('MONGO_PASSWORD'));
  return `mongodb://${user}:${password}@${host}:${port}/${encodeURIComponent(name)}?authSource=admin`;
}
