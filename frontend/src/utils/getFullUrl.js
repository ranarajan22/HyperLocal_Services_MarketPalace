export default function getFullUrl(path) {
  if (!path) return null;
  // If path is already absolute, return as-is
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  // If path starts with a slash, assume it's served from API base
  const api = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
  if (path.startsWith('/')) return `${api}${path}`;
  return `${api}/${path}`;
}
