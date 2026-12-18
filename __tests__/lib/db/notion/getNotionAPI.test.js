describe('getNotionAPI', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.resetModules()
    process.env = { ...originalEnv }
    delete process.env.API_BASE_URL
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it.each(['or', 'and'])(
    'preserves %s filters when the client combines conditions with AND',
    async operator => {
      const filter = {
        operator,
        filters: [
          {
            property: 'status',
            filter: { operator: 'enum_is_not', value: 'Invisible' }
          },
          { property: 'status', filter: { operator: 'is_empty' } }
        ]
      }
      const view = {
        query2: { filter, sort: [] },
        format: { property_filters: [] }
      }
      const options = { spaceId: 'space' }
      const client = {
        getCollectionData: jest.fn().mockResolvedValue('result'),
        getPage: () =>
          client.getCollectionData('collection', 'view', view, options)
      }
      const original = client.getCollectionData
      jest.doMock('notion-client', () => ({ NotionAPI: jest.fn(() => client) }))
      const notionAPI = require('@/lib/db/notion/getNotionAPI').default
      await expect(notionAPI.getPage('page-id')).resolves.toBe('result')
      const expected =
        operator === 'or' ? { operator: 'and', filters: [filter] } : filter
      expect(original).toHaveBeenCalledWith(
        'collection',
        'view',
        {
          ...view,
          query2: { ...view.query2, filter: expected }
        },
        options
      )
      expect(view.query2.filter).toBe(filter)
    }
  )

  it('sets the current Notion API host and User-Agent for notion-client', async () => {
    const NotionAPI = jest.fn().mockImplementation(() => ({
      getPage: jest.fn().mockResolvedValue({})
    }))
    jest.doMock('notion-client', () => ({ NotionAPI }))

    const notionAPI = require('@/lib/db/notion/getNotionAPI').default
    await notionAPI.getPage('page-id')

    expect(NotionAPI).toHaveBeenCalledWith(
      expect.objectContaining({
        apiBaseUrl: 'https://app.notion.com/api/v3',
        ofetchOptions: {
          headers: {
            'User-Agent':
              'NotionNext (+https://github.com/NotionNext/NotionNext)'
          }
        }
      })
    )
  })
})
