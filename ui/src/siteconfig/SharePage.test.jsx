import { forwardRef } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
// eslint-disable-next-line no-restricted-imports -- admin-only endpoints outside the data provider
import httpClient from '../dataProvider/httpClient'
import SharePage from './SharePage'

const { mockNotify } = vi.hoisted(() => ({ mockNotify: vi.fn() }))

vi.mock('react-admin', () => ({
  Title: () => null,
  useNotify: () => mockNotify,
  usePermissions: () => ({ permissions: 'admin', loaded: true }),
  // Fall back to the `_` text so labels read as they do in the app
  useTranslate: () => (key, options) => (options && options._) || key,
}))

vi.mock('../dataProvider/httpClient', () => ({ default: vi.fn() }))

vi.mock('../config', () => ({
  default: { siteName: 'Navidrome', brandingAssets: {}, shareStyle: {} },
  shareInfo: undefined,
}))

// The real player needs audio; the preview only needs it to draw
vi.mock('navidrome-music-player', () => ({
  default: forwardRef(function MockPlayer(props, _ref) {
    return <div data-testid="player">{props.audioLists[0].name}</div>
  }),
}))

const branding = {
  siteName: 'Navidrome',
  accentColor: '#123456',
  shareHeading: 'Old heading',
  shareFooter: '',
  shareAccent: '',
  shareBackground: '',
  shareHideCover: false,
  shareCss: '',
  loginCss: 'body { color: red; }',
  assets: {},
}

const frameBody = () => screen.getByTitle('Preview').contentDocument.body

describe('SharePage', () => {
  beforeEach(() => {
    mockNotify.mockClear()
    httpClient.mockReset()
    httpClient.mockResolvedValue({ json: { branding } })
  })

  const renderPage = async () => {
    render(
      <MemoryRouter>
        <SharePage />
      </MemoryRouter>,
    )
    return screen.findByLabelText('Heading text')
  }

  it('shows the saved heading in the form and the preview', async () => {
    await renderPage()

    expect(screen.getByLabelText('Heading text')).toHaveValue('Old heading')
    await waitFor(() =>
      expect(frameBody().textContent).toContain('Old heading'),
    )
  })

  it('updates the preview as the heading is typed, before saving', async () => {
    await renderPage()

    fireEvent.change(screen.getByLabelText('Heading text'), {
      target: { value: 'Listen here' },
    })

    await waitFor(() =>
      expect(frameBody().textContent).toContain('Listen here'),
    )
    expect(httpClient).toHaveBeenCalledTimes(1)
  })

  it('rejects custom CSS with a closing style tag and blocks saving', async () => {
    await renderPage()

    fireEvent.change(screen.getByLabelText('Custom CSS'), {
      target: { value: 'p { color: red; }</STYLE>' },
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Custom CSS must not contain a closing style tag',
    )
    expect(
      screen.getByRole('button', { name: 'siteconfig.branding.save' }),
    ).toBeDisabled()
  })

  it('keeps login CSS and other settings when saving the share page', async () => {
    httpClient.mockResolvedValueOnce({ json: { branding } })
    await renderPage()
    httpClient.mockResolvedValueOnce({
      json: { ...branding, shareHeading: 'New heading' },
    })

    fireEvent.change(screen.getByLabelText('Heading text'), {
      target: { value: 'New heading' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'siteconfig.branding.save' }),
    )

    await waitFor(() =>
      expect(httpClient).toHaveBeenCalledWith(
        '/api/siteconfig/branding',
        expect.objectContaining({ method: 'PUT' }),
      ),
    )
    const body = JSON.parse(
      httpClient.mock.calls.find((call) => call[1]?.method === 'PUT')[1].body,
    )
    expect(body.loginCss).toBe('body { color: red; }')
    expect(body.accentColor).toBe('#123456')
    expect(body.shareHeading).toBe('New heading')
  })
})
