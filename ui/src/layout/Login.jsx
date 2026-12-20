import React, { useState, useCallback, useEffect } from 'react'
import PropTypes from 'prop-types'
import { Field, Form } from 'react-final-form'
import { useDispatch } from 'react-redux'
import { useHistory, useLocation } from 'react-router-dom'
import Button from '@material-ui/core/Button'
import Card from '@material-ui/core/Card'
import CircularProgress from '@material-ui/core/CircularProgress'
import Link from '@material-ui/core/Link'
import TextField from '@material-ui/core/TextField'
import { ThemeProvider, makeStyles } from '@material-ui/core/styles'
import {
  createMuiTheme,
  useCheckAuth,
  useLogin,
  useNotify,
  useTranslate,
  useVersion,
} from 'react-admin'
import Logo from '../icons/android-icon-192x192.png'

import Notification from './Notification'
import { getAccentColor } from './layoutPreference'
import { spotifyTokens as t } from '../themes/spotifyLayout'
import useCurrentTheme from '../themes/useCurrentTheme'
import config from '../config'
import authProvider from '../authProvider'
import { clearQueue } from '../actions'
import { INSIGHTS_DOC_URL } from '../consts.js'
import { baseUrl } from '../utils'
import ProviderIcon from '../common/ProviderIcon'

const brandingAsset = (slot) =>
  config.brandingAssets && config.brandingAssets[slot]
    ? baseUrl('/app/' + config.brandingAssets[slot])
    : null
const logoSrc = brandingAsset('logo') || Logo
const loginBackgroundSrc =
  brandingAsset('login_background') || config.loginBackgroundURL

// The scrim sits above the background image so the card and text stay readable on any picture.
const SCRIM = 'linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.92))'
const backgroundImage = loginBackgroundSrc
  ? `${SCRIM}, url("${loginBackgroundSrc}")`
  : SCRIM

// Dynamic values read the accent from the props passed to useStyles({ accent })
const accentOf = (props) => props.accent
import { saveReturnPath } from '../loginReturnPath'

const useStyles = makeStyles(
  () => ({
    main: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      boxSizing: 'border-box',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      backgroundColor: t.ground,
      backgroundImage,
      backgroundRepeat: 'no-repeat',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    },
    card: {
      boxSizing: 'border-box',
      width: '100%',
      maxWidth: 400,
      margin: '0 auto',
      padding: '40px 32px 32px',
      borderRadius: 16,
      backgroundColor: t.panel,
      border: '1px solid rgba(255,255,255,0.06)',
      boxShadow: '0 16px 60px rgba(0,0,0,0.6)',
      '@media (max-width:400px)': {
        padding: '32px 20px 24px',
      },
    },
    logo: {
      display: 'flex',
      justifyContent: 'center',
    },
    icon: {
      display: 'block',
      width: 112,
      height: 112,
      maxWidth: '100%',
      objectFit: 'contain',
      backgroundColor: 'transparent',
    },
    systemName: {
      marginTop: 20,
      display: 'flex',
      justifyContent: 'center',
      textAlign: 'center',
      color: t.text,
      fontSize: '1.5rem',
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
      wordBreak: 'break-word',
    },
    systemNameLink: {
      color: 'inherit',
      textDecoration: 'none',
      '&:hover': { textDecoration: 'underline' },
    },
    welcome: {
      marginTop: 8,
      padding: '0 8px',
      display: 'flex',
      justifyContent: 'center',
      flexWrap: 'wrap',
      textAlign: 'center',
      color: t.muted,
      fontSize: '0.875rem',
      lineHeight: 1.5,
      '& a': { color: 'inherit' },
    },
    form: {
      marginTop: 28,
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
    },
    input: {
      minWidth: 0,
    },
    // Pill-shaped outlined inputs with an accent focus ring
    field: {
      '& .MuiInputLabel-outlined': {
        color: t.muted,
        transform: 'translate(20px, 18px) scale(1)',
      },
      '& .MuiInputLabel-outlined.MuiInputLabel-shrink': {
        transform: 'translate(20px, -8px) scale(0.75)',
      },
      '& .MuiInputLabel-root.Mui-focused': {
        color: accentOf,
      },
      '& .MuiOutlinedInput-root': {
        borderRadius: 500,
        backgroundColor: t.raised,
        color: t.text,
        transition: 'box-shadow 160ms',
      },
      '& .MuiOutlinedInput-input': {
        padding: '16px 20px',
      },
      '& .MuiOutlinedInput-notchedOutline': {
        borderColor: 'rgba(255,255,255,0.18)',
        transition: 'border-color 160ms',
      },
      '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
        borderColor: 'rgba(255,255,255,0.4)',
      },
      '& .MuiOutlinedInput-root.Mui-focused': {
        boxShadow: (props) => `0 0 0 3px ${props.accent}55`,
      },
      '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
        borderColor: accentOf,
        borderWidth: 2,
      },
      '& .MuiFormHelperText-root': {
        marginLeft: 20,
        marginRight: 20,
      },
    },
    actions: {
      display: 'flex',
      flexDirection: 'column',
      padding: 0,
      marginTop: 20,
    },
    button: {
      height: 48,
      borderRadius: 500,
      fontSize: '0.95rem',
      fontWeight: 700,
      letterSpacing: 0,
      textTransform: 'none',
      color: '#000',
      backgroundColor: accentOf,
      boxShadow: 'none',
      '&:hover': {
        backgroundColor: accentOf,
        filter: 'brightness(1.08)',
        boxShadow: 'none',
      },
      '&.Mui-disabled': {
        color: '#000',
        backgroundColor: accentOf,
        opacity: 0.6,
      },
    },
    divider: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      margin: '24px 0 16px',
      color: t.muted,
      fontSize: '0.8rem',
      '&::before, &::after': {
        content: '""',
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.12)',
      },
    },
    providers: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
    },
    sso: {
      position: 'relative',
      height: 48,
      borderRadius: 500,
      fontSize: '0.9rem',
      fontWeight: 700,
      textTransform: 'none',
      color: t.text,
      borderColor: 'rgba(255,255,255,0.3)',
      '&:hover': {
        borderColor: t.text,
        backgroundColor: 'rgba(255,255,255,0.06)',
      },
      '& .MuiButton-label': {
        display: 'block',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        padding: '0 40px',
      },
      '& .MuiButton-startIcon': {
        position: 'absolute',
        left: 20,
        top: '50%',
        transform: 'translateY(-50%)',
        margin: 0,
      },
    },
    pluginLogins: {
      marginTop: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
    },
    message: {
      marginTop: 16,
      padding: '0 8px',
      textAlign: 'center',
      wordBreak: 'break-word',
      fontSize: '0.875em',
      color: t.muted,
    },
  }),
  { name: 'NDLogin' },
)

const renderInput = ({
  meta: { touched, error } = {},
  input: { ...inputProps },
  ...props
}) => (
  <TextField
    variant="outlined"
    error={!!(touched && error)}
    inputProps={{
      // mobile keyboards: suppress capitalization and correction for login related fields
      autocapitalize: 'none',
      autocorrect: 'off',
      ...inputProps,
    }}
    helperText={touched && error}
    {...props}
    fullWidth
  />
)

const startOidcLogin = (id) => {
  window.location.href = baseUrl(`/auth/oidc/${encodeURIComponent(id)}/login`)
}

const PluginLogins = ({ disabled }) => {
  const classes = useStyles()
  const { state } = useLocation()
  if (!config.pluginLogins?.length) {
    return null
  }
  return (
    <div className={classes.pluginLogins}>
      {config.pluginLogins.map(({ label, url }) => (
        <Button
          key={url}
          href={url}
          onClick={() => saveReturnPath(state)}
          // Keeps focus in the form: blurring it shows "Required" and shifts this button from under the pointer
          onMouseDown={(e) => e.preventDefault()}
          variant="outlined"
          disabled={disabled}
          className={classes.sso}
          fullWidth
        >
          {label}
        </Button>
      ))}
    </div>
  )
}

PluginLogins.propTypes = {
  disabled: PropTypes.bool,
}

const pluginLoginErrors = {
  not_allowed: 'ra.auth.pluginLoginNotAllowed',
  failed: 'ra.auth.pluginLoginFailed',
}

const FormLogin = ({ loading, handleSubmit, validate, hidePassword }) => {
  const translate = useTranslate()
  const accent = getAccentColor()
  const classes = useStyles({ accent })
  const authProviders = config.authProviders || []

  return (
    <Form
      onSubmit={handleSubmit}
      validate={validate}
      render={({ handleSubmit }) => (
        <form onSubmit={handleSubmit} noValidate>
          <div className={classes.main}>
            <Card className={classes.card}>
              <div className={classes.logo}>
                <img src={logoSrc} className={classes.icon} alt={'logo'} />
              </div>
              <div className={classes.systemName}>
                {config.siteName === 'Navidrome' ? (
                  <a
                    href="https://www.navidrome.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={classes.systemNameLink}
                  >
                    {config.siteName}
                  </a>
                ) : (
                  <span>{config.siteName}</span>
                )}
              </div>
              {config.welcomeMessage && (
                <div
                  className={classes.welcome}
                  // Safe: the server already sanitizes this HTML
                  dangerouslySetInnerHTML={{ __html: config.welcomeMessage }}
                />
              )}
              {!hidePassword && (
                <>
                  <div className={classes.form}>
                    <div className={`${classes.input} ${classes.field}`}>
                      <Field
                        autoFocus
                        name="username"
                        component={renderInput}
                        label={translate('ra.auth.username')}
                        disabled={loading}
                        spellCheck={false}
                      />
                    </div>
                    <div className={`${classes.input} ${classes.field}`}>
                      <Field
                        name="password"
                        component={renderInput}
                        label={translate('ra.auth.password')}
                        type="password"
                        disabled={loading}
                      />
                    </div>
                  </div>
                  <div className={classes.actions}>
                    <Button
                      variant="contained"
                      type="submit"
                      color="primary"
                      disabled={loading}
                      className={classes.button}
                      fullWidth
                    >
                      {loading && (
                        <CircularProgress
                          size={22}
                          thickness={3}
                          color="inherit"
                        />
                      )}
                      {translate('ra.auth.sign_in')}
                    </Button>
                  </div>
                </>
              )}
              {!config.firstTime && authProviders.length > 0 && (
                <>
                  {!hidePassword && (
                    <div className={classes.divider}>
                      {translate('login.or', { _: 'or' })}
                    </div>
                  )}
                  <div className={classes.providers}>
                    {authProviders.map((provider) => (
                      <Button
                        key={provider.id}
                        type="button"
                        variant="outlined"
                        fullWidth
                        disabled={loading}
                        className={classes.sso}
                        onClick={() => startOidcLogin(provider.id)}
                        startIcon={
                          <ProviderIcon provider={provider} size={20} />
                        }
                      >
                        {translate('login.signInWith', { name: provider.name })}
                      </Button>
                    ))}
                  </div>
                </>
              )}
              <PluginLogins disabled={loading} />
            </Card>
            <Notification />
          </div>
        </form>
      )}
    />
  )
}

const InsightsNotice = ({ url }) => {
  const translate = useTranslate()
  const classes = useStyles({ accent: getAccentColor() })

  const anchorRegex = /\[(.+?)]/g
  const originalMsg = translate('ra.auth.insightsCollectionNote')

  // Split the entire message on newlines
  const lines = originalMsg.split('\n')

  const renderedLines = lines.map((line, lineIndex) => {
    const segments = []
    let lastIndex = 0
    let match

    // Find bracketed text in each line
    while ((match = anchorRegex.exec(line)) !== null) {
      // match.index is where "[something]" starts
      // match[1] is the text inside the brackets
      const bracketText = match[1]

      // Push the text before the bracket
      segments.push(line.slice(lastIndex, match.index))

      // Push the <Link> component
      segments.push(
        <Link
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          key={`${lineIndex}-${match.index}`}
          style={{ cursor: 'pointer' }}
        >
          {bracketText}
        </Link>,
      )

      // Update lastIndex to the character right after the bracketed text
      lastIndex = match.index + match[0].length
    }

    // Push the remaining text after the last bracket
    segments.push(line.slice(lastIndex))

    // Return this line’s parts, plus a <br/> if not the last line
    return (
      <React.Fragment key={lineIndex}>
        {segments}
        {lineIndex < lines.length - 1 && <br />}
      </React.Fragment>
    )
  })

  return <div className={classes.message}>{renderedLines}</div>
}

const FormSignUp = ({ loading, handleSubmit, validate }) => {
  const translate = useTranslate()
  const accent = getAccentColor()
  const classes = useStyles({ accent })

  return (
    <Form
      onSubmit={handleSubmit}
      validate={validate}
      render={({ handleSubmit }) => (
        <form onSubmit={handleSubmit} noValidate>
          <div className={classes.main}>
            <Card className={classes.card}>
              <div className={classes.logo}>
                <img src={logoSrc} className={classes.icon} alt={'logo'} />
              </div>
              <div className={classes.welcome}>
                {translate('ra.auth.welcome1')}
              </div>
              <div className={classes.welcome}>
                {translate('ra.auth.welcome2')}
              </div>
              <div className={classes.form}>
                <div className={`${classes.input} ${classes.field}`}>
                  <Field
                    autoFocus
                    name="username"
                    component={renderInput}
                    label={translate('ra.auth.username')}
                    disabled={loading}
                    spellCheck={false}
                  />
                </div>
                <div className={`${classes.input} ${classes.field}`}>
                  <Field
                    name="password"
                    component={renderInput}
                    label={translate('ra.auth.password')}
                    type="password"
                    disabled={loading}
                  />
                </div>
                <div className={`${classes.input} ${classes.field}`}>
                  <Field
                    name="confirmPassword"
                    component={renderInput}
                    label={translate('ra.auth.confirmPassword')}
                    type="password"
                    disabled={loading}
                  />
                </div>
              </div>
              <div className={classes.actions}>
                <Button
                  variant="contained"
                  type="submit"
                  color="primary"
                  disabled={loading}
                  className={classes.button}
                  fullWidth
                >
                  {loading && (
                    <CircularProgress size={22} thickness={3} color="inherit" />
                  )}
                  {translate('ra.auth.buttonCreateAdmin')}
                </Button>
              </div>
              <InsightsNotice url={INSIGHTS_DOC_URL} />
            </Card>
            <Notification />
          </div>
        </form>
      )}
    />
  )
}

const Login = ({ location }) => {
  const [loading, setLoading] = useState(false)
  const translate = useTranslate()
  const notify = useNotify()
  const login = useLogin()
  const dispatch = useDispatch()
  const checkAuth = useCheckAuth()
  const history = useHistory()
  const { search } = useLocation()

  // Admin custom CSS for the login page. Added while the page is mounted only.
  useEffect(() => {
    if (typeof config.loginCss !== 'string' || !config.loginCss.trim()) {
      return
    }
    const style = document.createElement('style')
    style.setAttribute('data-nd-login-css', '')
    style.textContent = config.loginCss
    document.head.appendChild(style)
    return () => style.remove()
  }, [])

  // Signed-in users opening #/login go straight to the app;
  // replace keeps Back from bouncing.
  useEffect(() => {
    checkAuth({}, false)
      .then(() => history.replace('/'))
      .catch(() => {})
  }, [checkAuth, history])

  // The OIDC callback redirects back here with either a one-time code to exchange
  // or an error message in the query string (HashRouter keeps it inside the hash)
  useEffect(() => {
    const params = new URLSearchParams(search)
    const oidcCode = params.get('oidc_code')
    const oidcError = params.get('oidc_error')
    if (!oidcCode && !oidcError) {
      return
    }
    // Drop the one-time params so a refresh does not repeat them
    history.replace('/login')
    if (oidcError) {
      notify(oidcError, 'error')
      return
    }
    setLoading(true)
    dispatch(clearQueue())
    authProvider
      .oidcLogin(oidcCode)
      .then(() => history.replace('/'))
      .catch((error) => {
        setLoading(false)
        notify(error?.message || 'ra.auth.sign_in_error', 'error')
      })
  }, [search, history, notify, dispatch])

  useEffect(() => {
    if (!config.loginError) {
      return
    }
    notify(
      pluginLoginErrors[config.loginError] || pluginLoginErrors.failed,
      'warning',
    )
    // Shown once: the server sends it only on the page load that follows a failed plugin login
    delete config.loginError
  }, [notify])

  const handleSubmit = useCallback(
    (auth) => {
      setLoading(true)
      dispatch(clearQueue())
      login(auth, location.state ? location.state.nextPathname : '/').catch(
        (error) => {
          setLoading(false)
          notify(
            typeof error === 'string'
              ? error
              : typeof error === 'undefined' || !error.message
                ? 'ra.auth.sign_in_error'
                : error.message,
            'warning',
          )
        },
      )
    },
    [dispatch, login, notify, setLoading, location],
  )

  const validateLogin = useCallback(
    (values) => {
      const errors = {}
      if (!values.username) {
        errors.username = translate('ra.validation.required')
      }
      if (!values.password) {
        errors.password = translate('ra.validation.required')
      }
      return errors
    },
    [translate],
  )

  const validateSignup = useCallback(
    (values) => {
      const errors = validateLogin(values)
      const regex = /^\w+$/g
      if (values.username && !values.username.match(regex)) {
        errors.username = translate('ra.validation.invalidChars')
      }
      if (!values.confirmPassword) {
        errors.confirmPassword = translate('ra.validation.required')
      }
      if (values.confirmPassword !== values.password) {
        errors.confirmPassword = translate('ra.validation.passwordDoesNotMatch')
      }
      return errors
    },
    [translate, validateLogin],
  )

  if (config.firstTime) {
    return (
      <FormSignUp
        handleSubmit={handleSubmit}
        validate={validateSignup}
        loading={loading}
      />
    )
  }
  // Opening #/login?password shows the form anyway, for when the identity provider is down
  const hidePassword =
    config.hidePasswordLogin &&
    config.pluginLogins?.length > 0 &&
    !new URLSearchParams(location.search).has('password')
  return (
    <FormLogin
      handleSubmit={handleSubmit}
      validate={validateLogin}
      loading={loading}
      hidePassword={hidePassword}
    />
  )
}

Login.propTypes = {
  authProvider: PropTypes.func,
  previousRoute: PropTypes.string,
}

// We need to put the ThemeProvider decoration in another component
// Because otherwise the useStyles() hook used in Login won't get
// the right theme
const LoginWithTheme = (props) => {
  const theme = useCurrentTheme()
  const version = useVersion()

  return (
    <ThemeProvider theme={createMuiTheme(theme)}>
      <Login key={version} {...props} />
    </ThemeProvider>
  )
}

export default LoginWithTheme
