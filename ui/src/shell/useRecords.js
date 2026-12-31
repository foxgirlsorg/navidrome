import { useEffect, useState } from 'react'
import { useDataProvider } from 'react-admin'
import { useSelector } from 'react-redux'

// `data` is undefined while loading; a list that fails is empty, so the rest of the screen stays.
export const useRecords = (resource, { sort, filter, perPage, skip }) => {
  const dataProvider = useDataProvider()
  const [result, setResult] = useState()
  const library = useSelector((s) => s.library?.selectedLibraries)
  // Loved, rated and played songs change under an open page.
  const version = useSelector((s) => s.admin?.ui?.viewVersion)
  const query = JSON.stringify({ sort, filter, perPage, library })
  useEffect(() => {
    if (skip) return undefined
    let gone = false
    const params = JSON.parse(query)
    dataProvider
      .getList(resource, {
        pagination: { page: 1, perPage: params.perPage },
        sort: params.sort,
        filter: params.filter || {},
      })
      .then(({ data, total }) => !gone && setResult({ query, data, total }))
      .catch(() => !gone && setResult({ query, data: [], total: 0 }))
    return () => {
      gone = true
    }
  }, [dataProvider, resource, query, skip, version])
  return skip ? {} : result || {}
}
