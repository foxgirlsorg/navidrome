import React from 'react'
import { Route } from 'react-router-dom'
import Personal from './personal/Personal'
import AuthProviders from './siteconfig/AuthProviders'
import Branding from './siteconfig/Branding'
import ServerSettings from './siteconfig/ServerSettings'

const routes = [
  <Route exact path="/personal" render={() => <Personal />} key={'personal'} />,
  <Route
    exact
    path="/siteconfig/auth"
    render={() => <AuthProviders />}
    key={'siteconfig-auth'}
  />,
  <Route
    exact
    path="/siteconfig/branding"
    render={() => <Branding />}
    key={'siteconfig-branding'}
  />,
  <Route
    exact
    path="/siteconfig/settings"
    render={() => <ServerSettings />}
    key={'siteconfig-settings'}
  />,
]

export default routes
