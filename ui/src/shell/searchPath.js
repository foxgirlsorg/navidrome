export const SEARCH_PATH = '/search'
export const searchText = (search) => new URLSearchParams(search).get('q') || ''
