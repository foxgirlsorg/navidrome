import React, { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useNotify, useTranslate } from 'react-admin'
import {
  Box,
  Breadcrumbs,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  TextField,
  Typography,
  makeStyles,
  useMediaQuery,
} from '@material-ui/core'
import FolderIcon from '@material-ui/icons/Folder'
import ChevronRightIcon from '@material-ui/icons/ChevronRight'
// eslint-disable-next-line no-restricted-imports -- admin-only endpoints outside the data provider
import httpClient from '../dataProvider/httpClient'

const FOLDERS_URL = '/api/siteconfig/storage/folders'
const LIBRARY_URL = '/api/library'

const useStyles = makeStyles((theme) => ({
  block: {
    marginTop: theme.spacing(3),
    padding: theme.spacing(2),
    borderRadius: theme.shape.borderRadius,
    background: theme.palette.action.hover,
    maxWidth: '100%',
    overflowX: 'hidden',
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
  },
  hint: { marginTop: theme.spacing(1) },
  chosen: { marginTop: theme.spacing(2) },
  path: { wordBreak: 'break-all' },
  addRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
  },
  name: { minWidth: 0, width: '100%' },
  crumbs: { wordBreak: 'break-all' },
  paper: {
    boxShadow: 'none',
    background: theme.palette.background.paper,
    maxWidth: '100%',
  },
  list: {
    maxHeight: '50vh',
    overflowY: 'auto',
    overflowX: 'hidden',
    margin: theme.spacing(0, -1),
  },
  row: {
    height: 48,
    borderRadius: theme.shape.borderRadius,
  },
  rowIcon: { minWidth: 40 },
  rowName: { wordBreak: 'break-all' },
  center: {
    display: 'flex',
    justifyContent: 'center',
    padding: theme.spacing(3),
  },
}))

const errorMessage = (e) => (e && e.body && e.body.error) || e.message

const splitPath = (prefix) => (prefix ? prefix.split('/') : [])

const defaultLibraryName = (bucket, selected) => {
  const parts = splitPath(selected)
  return parts.length ? parts[parts.length - 1] : bucket
}

const FolderPicker = ({ bucket, disabled }) => {
  const translate = useTranslate()
  const notify = useNotify()
  const classes = useStyles()
  const fullScreen = useMediaQuery((theme) => theme.breakpoints.down('xs'))

  const [open, setOpen] = useState(false)
  const [prefix, setPrefix] = useState('')
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [unavailable, setUnavailable] = useState(false)
  const [selected, setSelected] = useState(null)
  const [libraryName, setLibraryName] = useState('')
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    setSelected(null)
    setAdded(false)
  }, [bucket])

  useEffect(() => {
    setUnavailable(false)
  }, [bucket, disabled])

  useEffect(() => {
    if (!open) {
      return undefined
    }
    let active = true
    setLoading(true)
    setError('')
    const query = prefix ? `?prefix=${encodeURIComponent(prefix)}` : ''
    httpClient(`${FOLDERS_URL}${query}`)
      .then(({ json }) => {
        if (active) {
          setFolders((json && json.folders) || [])
        }
      })
      .catch((e) => {
        if (!active) {
          return
        }
        setFolders([])
        if (e.status === 422) {
          setUnavailable(true)
          setOpen(false)
        } else {
          setError(errorMessage(e))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [open, prefix])

  const segments = splitPath(prefix)
  const crumbs = [
    { label: bucket, path: '' },
    ...segments.map((segment, i) => ({
      label: segment,
      path: segments.slice(0, i + 1).join('/'),
    })),
  ]

  const openDialog = () => {
    setPrefix(selected || '')
    setOpen(true)
  }

  const handleUse = () => {
    setSelected(prefix)
    setLibraryName(defaultLibraryName(bucket, prefix))
    setAdded(false)
    setOpen(false)
  }

  const chosenPath = selected ? `s3://${bucket}/${selected}` : `s3://${bucket}`

  const handleAdd = () => {
    setAdding(true)
    httpClient(LIBRARY_URL, {
      method: 'POST',
      body: JSON.stringify({ name: libraryName.trim(), path: chosenPath }),
    })
      .then(() => {
        setAdded(true)
        notify(
          translate('siteconfig.storage.libraryAdded', {
            _: 'Library added. A scan started.',
          }),
          'success',
        )
      })
      .catch((e) =>
        notify(
          translate('siteconfig.storage.libraryAddError', {
            _: 'Could not add library: %{error}',
            error: errorMessage(e),
          }),
          'error',
        ),
      )
      .finally(() => setAdding(false))
  }

  const browseBlocked = disabled || unavailable

  return (
    <div className={classes.block}>
      <Typography variant="subtitle1">
        {translate('siteconfig.storage.folder.title', {
          _: 'Music folder',
        })}
      </Typography>
      <Typography variant="body2" color="textSecondary">
        {translate('siteconfig.storage.folder.description', {
          _: 'Pick the folder inside the bucket that holds your music, then add it as a library.',
        })}
      </Typography>
      <div className={classes.actions}>
        <Button
          variant="outlined"
          startIcon={<FolderIcon />}
          disabled={browseBlocked}
          onClick={openDialog}
        >
          {translate('siteconfig.storage.folder.choose', {
            _: 'Choose folder…',
          })}
        </Button>
      </div>
      {browseBlocked && (
        <Typography
          variant="body2"
          color="textSecondary"
          className={classes.hint}
        >
          {translate('siteconfig.storage.folder.saveFirst', {
            _: 'Save the connection first to browse.',
          })}
        </Typography>
      )}

      {selected !== null && (
        <div className={classes.chosen}>
          <Typography className={classes.path}>{chosenPath}</Typography>
          <TextField
            fullWidth
            margin="dense"
            variant="outlined"
            label={translate('siteconfig.storage.folder.libraryName', {
              _: 'Library name',
            })}
            value={libraryName}
            onChange={(e) => setLibraryName(e.target.value)}
          />
          <div className={classes.addRow}>
            <Button
              variant="contained"
              color="primary"
              disabled={adding || added || !libraryName.trim()}
              onClick={handleAdd}
            >
              {translate('siteconfig.storage.folder.addLibrary', {
                _: 'Add as library',
              })}
            </Button>
            {adding && <CircularProgress size={20} />}
            {added && (
              <Button component={RouterLink} to="/library" color="primary">
                {translate('siteconfig.storage.folder.openLibraries', {
                  _: 'Open libraries',
                })}
              </Button>
            )}
          </div>
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
        fullScreen={fullScreen}
        PaperProps={{ className: classes.paper }}
      >
        <DialogTitle>
          {translate('siteconfig.storage.folder.dialogTitle', {
            _: 'Choose folder',
          })}
        </DialogTitle>
        <DialogContent>
          <Breadcrumbs aria-label="breadcrumb" className={classes.crumbs}>
            {crumbs.map((crumb, i) =>
              i === crumbs.length - 1 ? (
                <Typography key={crumb.path} color="textPrimary">
                  {crumb.label}
                </Typography>
              ) : (
                <Link
                  key={crumb.path}
                  component="button"
                  type="button"
                  color="inherit"
                  onClick={() => setPrefix(crumb.path)}
                >
                  {crumb.label}
                </Link>
              ),
            )}
          </Breadcrumbs>
          <Box className={classes.list}>
            {loading ? (
              <div className={classes.center}>
                <CircularProgress />
              </div>
            ) : error ? (
              <Typography color="error" variant="body2">
                {error}
              </Typography>
            ) : folders.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                {translate('siteconfig.storage.folder.empty', {
                  _: 'No sub-folders here',
                })}
              </Typography>
            ) : (
              <List disablePadding>
                {folders.map((name) => (
                  <ListItem
                    button
                    key={name}
                    className={classes.row}
                    onClick={() => setPrefix(segments.concat(name).join('/'))}
                  >
                    <ListItemIcon className={classes.rowIcon}>
                      <FolderIcon />
                    </ListItemIcon>
                    <ListItemText
                      className={classes.name}
                      primary={name}
                      primaryTypographyProps={{
                        className: classes.rowName,
                      }}
                    />
                    <ChevronRightIcon color="action" />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>
            {translate('siteconfig.storage.folder.cancel', {
              _: 'Cancel',
            })}
          </Button>
          <Button variant="contained" color="primary" onClick={handleUse}>
            {translate('siteconfig.storage.folder.useFolder', {
              _: 'Use this folder',
            })}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  )
}

export default FolderPicker
