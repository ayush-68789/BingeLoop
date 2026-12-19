export function applyMovieDraft(movie, draft) {
  return draft && movie?._id === draft._id ? { ...movie, ...draft } : movie;
}
