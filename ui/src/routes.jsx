import React from 'react'
import { Route } from 'react-router-dom'
import Personal from './personal/Personal'
import AuthProviders from './siteconfig/AuthProviders'

const routes = [
  <Route exact path="/personal" render={() => <Personal />} key={'personal'} />,
  <Route
    exact
    path="/siteconfig/auth"
    render={() => <AuthProviders />}
    key={'siteconfig-auth'}
  />,
]

export default routes
