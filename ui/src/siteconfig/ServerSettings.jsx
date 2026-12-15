import React, { useEffect, useMemo, useState } from 'react'
import { Title, useNotify, usePermissions, useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  ExpansionPanel,
  ExpansionPanelDetails,
  ExpansionPanelSummary,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
  makeStyles,
} from '@material-ui/core'
import ExpandMoreIcon from '@material-ui/icons/ExpandMore'
import LockIcon from '@material-ui/icons/Lock'
import ReplayIcon from '@material-ui/icons/Replay'
import SaveIcon from '@material-ui/icons/Save'
import WarningIcon from '@material-ui/icons/Warning'
// eslint-disable-next-line no-restricted-imports -- admin-only endpoints outside the data provider
import httpClient from '../dataProvider/httpClient'
import config from '../config'

const SETTINGS_URL = '/api/adminsettings'
const DEVELOPER_GROUP = 'Developer'
const GROUP_ORDER = ['General', 'Interface', 'Features']

const useStyles = makeStyles((theme) => ({
  root: { marginTop: '1em', overflowX: 'hidden' },
  hint: { marginBottom: theme.spacing(2) },
  banner: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1.5),
    marginBottom: theme.spacing(2),
    borderRadius: theme.shape.borderRadius,
    border: `1px solid ${theme.palette.divider}`,
  },
  details: { display: 'block' },
  warning: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    color: theme.palette.error.main,
    marginBottom: theme.spacing(2),
  },
  row: {
    padding: theme.spacing(1, 0),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  defaultText: { overflowWrap: 'anywhere' },
  inputRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
  inputWrap: {
    flex: 1,
    minWidth: 0,
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(0.5),
  },
  saveBar: {
    position: 'sticky',
    bottom: 0,
    zIndex: 1,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing(1),
    padding: theme.spacing(2),
    marginTop: theme.spacing(2),
    backgroundColor: theme.palette.background.paper,
    borderTop: `1px solid ${theme.palette.divider}`,
  },
}))

const errorMessage = (e) => (e && e.body && e.body.error) || e.message

// Plain text form of a setting value (lists are comma separated)
const textOf = (raw) =>
  raw === null || raw === undefined
    ? ''
    : Array.isArray(raw)
      ? raw.join(',')
      : String(raw)

// Value as shown in an input for the given setting type
const inputFrom = (type, raw) =>
  type === 'bool' ? raw === true || raw === 'true' : textOf(raw)

const isInvalidNumber = (type, raw) => {
  if (type !== 'int' && type !== 'float') {
    return false
  }
  const text = String(raw === null || raw === undefined ? '' : raw).trim()
  if (text === '') {
    return true
  }
  return type === 'int' ? !/^-?\d+$/.test(text) : Number.isNaN(Number(text))
}

// Converts an edited input value into the JSON value the API expects
const parseValue = (type, raw) => {
  if (raw === null) {
    return null
  }
  if (type === 'bool') {
    return Boolean(raw)
  }
  if (type === 'int') {
    return parseInt(raw, 10)
  }
  if (type === 'float') {
    return Number(raw)
  }
  return raw
}

const ServerSettings = () => {
  const translate = useTranslate()
  const notify = useNotify()
  const classes = useStyles()
  const { permissions, loaded } = usePermissions()
  const isAdmin = permissions === 'admin'

  const [settings, setSettings] = useState([])
  // Pending edits keyed by setting key; null means "reset to default"
  const [edits, setEdits] = useState({})
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [restartNeeded, setRestartNeeded] = useState(false)

  useEffect(() => {
    if (!isAdmin) {
      return
    }
    setLoading(true)
    httpClient(SETTINGS_URL)
      .then(({ json }) => setSettings(Array.isArray(json) ? json : []))
      .catch((e) =>
        notify('siteconfig.settings.loadError', 'error', {
          error: errorMessage(e),
        }),
      )
      .finally(() => setLoading(false))
  }, [isAdmin, notify])

  const query = search.trim().toLowerCase()

  const groups = useMemo(() => {
    const map = new Map()
    settings.forEach((s) => {
      if (query && !s.key.toLowerCase().includes(query)) {
        return
      }
      if (!map.has(s.group)) {
        map.set(s.group, [])
      }
      map.get(s.group).push(s)
    })
    // General options first, integrations in the middle, Developer last
    const rank = (g) => {
      const i = GROUP_ORDER.indexOf(g)
      if (g === DEVELOPER_GROUP) return GROUP_ORDER.length + 1
      return i === -1 ? GROUP_ORDER.length : i
    }
    return Array.from(map.entries()).sort(
      ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b),
    )
  }, [settings, query])

  if (loaded && !isAdmin) {
    return (
      <Card className={classes.root}>
        <CardContent>
          <Typography>{translate('siteconfig.settings.adminOnly')}</Typography>
        </CardContent>
      </Card>
    )
  }

  const pendingKeys = Object.keys(edits)
  const typeOf = (key) => {
    const s = settings.find((x) => x.key === key)
    return s ? s.type : 'string'
  }
  const hasInvalid = pendingKeys.some((key) =>
    isInvalidNumber(typeOf(key), edits[key]),
  )

  // Records an edit, dropping it again when it matches the stored value
  const changeSetting = (setting, value) =>
    setEdits((prev) => {
      const next = { ...prev }
      if (value === inputFrom(setting.type, setting.value)) {
        delete next[setting.key]
      } else {
        next[setting.key] = value
      }
      return next
    })

  const toggleReset = (setting) =>
    setEdits((prev) => {
      const next = { ...prev }
      if (next[setting.key] === null) {
        delete next[setting.key]
      } else {
        next[setting.key] = null
      }
      return next
    })

  const isOpen = (group) => {
    if (query) {
      return true
    }
    return group in expanded ? expanded[group] : group !== DEVELOPER_GROUP
  }

  const handleSave = () => {
    const body = {}
    settings.forEach((s) => {
      if (s.key in edits) {
        body[s.key] = parseValue(s.type, edits[s.key])
      }
    })
    setSaving(true)
    httpClient(SETTINGS_URL, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
      .then(({ json }) => {
        if (Array.isArray(json)) {
          setSettings(json)
        }
        setEdits({})
        setRestartNeeded(true)
        notify('siteconfig.settings.saved', 'info')
      })
      .catch((e) =>
        notify('siteconfig.settings.saveError', 'error', {
          error: errorMessage(e),
        }),
      )
      .finally(() => setSaving(false))
  }

  const renderSetting = (setting) => {
    const { key, type, secret, locked, overridden } = setting
    const pending = key in edits
    const pendingReset = pending && edits[key] === null
    const raw = pending
      ? pendingReset
        ? setting.default
        : edits[key]
      : setting.value
    const shown = inputFrom(type, raw)
    const invalid = pending && isInvalidNumber(type, edits[key])
    const showReset = overridden && !locked

    const control =
      type === 'bool' ? (
        <FormControlLabel
          label={key}
          control={
            <Switch
              checked={shown}
              disabled={locked}
              color="primary"
              onChange={(e) => changeSetting(setting, e.target.checked)}
            />
          }
        />
      ) : (
        <TextField
          fullWidth
          margin="dense"
          variant="outlined"
          label={key}
          type={
            secret
              ? 'password'
              : type === 'int' || type === 'float'
                ? 'number'
                : 'text'
          }
          autoComplete="off"
          value={shown}
          disabled={locked}
          error={invalid}
          helperText={
            invalid ? translate('siteconfig.settings.invalidNumber') : undefined
          }
          inputProps={
            type === 'int'
              ? { step: 1 }
              : type === 'float'
                ? { step: 'any' }
                : undefined
          }
          onChange={(e) => changeSetting(setting, e.target.value)}
        />
      )

    return (
      <div key={key} className={classes.row}>
        <div className={classes.inputRow}>
          <div className={classes.inputWrap}>{control}</div>
          {showReset && (
            <Button
              size="small"
              startIcon={<ReplayIcon />}
              onClick={() => toggleReset(setting)}
            >
              {pendingReset
                ? translate('siteconfig.settings.undoReset')
                : translate('siteconfig.settings.reset')}
            </Button>
          )}
        </div>
        <div className={classes.chips}>
          {overridden && (
            <Chip
              size="small"
              color="primary"
              label={translate('siteconfig.settings.overridden')}
            />
          )}
          {locked && (
            <Chip
              size="small"
              icon={<LockIcon />}
              label={translate('siteconfig.settings.locked')}
            />
          )}
          {pending && (
            <Chip
              size="small"
              variant="outlined"
              label={translate('siteconfig.settings.unsaved')}
            />
          )}
        </div>
        {!secret && (
          <Typography
            variant="caption"
            color="textSecondary"
            component="div"
            className={classes.defaultText}
          >
            {translate('siteconfig.settings.default', {
              value: textOf(setting.default) || '-',
            })}
          </Typography>
        )}
      </div>
    )
  }

  const renderGroup = ([group, items]) => (
    <ExpansionPanel
      key={group}
      expanded={isOpen(group)}
      onChange={(_, open) =>
        setExpanded((prev) => ({ ...prev, [group]: open }))
      }
    >
      <ExpansionPanelSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="h6">{group}</Typography>
      </ExpansionPanelSummary>
      <ExpansionPanelDetails className={classes.details}>
        {group === DEVELOPER_GROUP && (
          <Typography variant="body2" className={classes.warning}>
            <WarningIcon fontSize="small" />
            {translate('siteconfig.settings.developerWarning')}
          </Typography>
        )}
        {items.map(renderSetting)}
      </ExpansionPanelDetails>
    </ExpansionPanel>
  )

  return (
    <Card className={classes.root}>
      <Title
        title={config.siteName + ' - ' + translate('siteconfig.menu.settings')}
      />
      <CardContent>
        <Typography variant="h5">
          {translate('siteconfig.menu.settings')}
        </Typography>
        <Typography variant="body2" className={classes.hint}>
          {translate('siteconfig.settings.description')}
        </Typography>
        {restartNeeded && (
          <Typography variant="body2" role="alert" className={classes.banner}>
            <ReplayIcon fontSize="small" />
            {translate('siteconfig.settings.restartBanner')}
          </Typography>
        )}
        <TextField
          fullWidth
          margin="dense"
          variant="outlined"
          type="search"
          label={translate('siteconfig.settings.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={classes.hint}
        />
        {loading ? (
          <CircularProgress />
        ) : settings.length === 0 ? (
          <Typography>{translate('siteconfig.settings.empty')}</Typography>
        ) : groups.length === 0 ? (
          <Typography>{translate('siteconfig.settings.noResults')}</Typography>
        ) : (
          groups.map(renderGroup)
        )}
      </CardContent>
      <div className={classes.saveBar}>
        <Typography variant="body2">
          {pendingKeys.length > 0
            ? translate('siteconfig.settings.pending', {
                count: pendingKeys.length,
              })
            : translate('siteconfig.settings.noChanges')}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<SaveIcon />}
          disabled={saving || loading || pendingKeys.length === 0 || hasInvalid}
          onClick={handleSave}
        >
          {translate('siteconfig.settings.save')}
        </Button>
      </div>
    </Card>
  )
}

export default ServerSettings
