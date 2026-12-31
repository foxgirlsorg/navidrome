import React from 'react'
import { Route, Redirect } from 'react-router-dom'
import Personal from './personal/Personal'
import AuthProviders from './siteconfig/AuthProviders'
import Branding from './siteconfig/Branding'
import SharePage from './siteconfig/SharePage'
import ServerSettings from './siteconfig/ServerSettings'
import Storage from './siteconfig/Storage'
import AdminHome from './shell/AdminHome'
import Stats from './stats/Stats'
import LikedSongs from './shell/LikedSongs'
import Search from './shell/Search'
import ServerListening from './stats/ServerListening'

const routes = [
  <Route exact path="/admin" render={() => <AdminHome />} key={'admin'} />,
  <Route
    exact
    path="/siteconfig/:page"
    render={({ match }) => <Redirect to={`/admin/${match.params.page}`} />}
    key={'siteconfig-legacy'}
  />,
  <Route exact path="/stats" render={() => <Stats />} key={'stats'} />,
  <Route
    exact
    path="/admin/listening/:userId?"
    render={({ match }) => <ServerListening userId={match.params.userId} />}
    key={'admin-listening'}
  />,
  <Route exact path="/search" render={() => <Search />} key={'search'} />,
  <Route exact path="/liked" render={() => <LikedSongs />} key={'liked'} />,
  <Route exact path="/personal" render={() => <Personal />} key={'personal'} />,
  <Route
    exact
    path="/admin/auth"
    render={() => <AuthProviders />}
    key={'siteconfig-auth'}
  />,
  <Route
    exact
    path="/admin/branding"
    render={() => <Branding />}
    key={'siteconfig-branding'}
  />,
  <Route
    exact
    path="/admin/share-page"
    render={() => <SharePage />}
    key={'siteconfig-share-page'}
  />,
  <Route
    exact
    path="/admin/storage"
    render={() => <Storage />}
    key={'siteconfig-storage'}
  />,
  <Route
    exact
    path="/admin/settings"
    render={() => <ServerSettings />}
    key={'siteconfig-settings'}
  />,
]

export default routes
