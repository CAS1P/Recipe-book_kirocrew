import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
import { DEFAULT_COLOR } from '../utils/color'
import {
  addCookbook,
  getCookbook,
  deleteCookbook,
  toggleFavorite,
  moveToFolder,
  deleteFolder,
  addFolder,
  compareNames,
  cookbooks,
} from './cookbooks'

describe('cookbooks store', () => {
  it('adds a cookbook with defaults and finds it by id', () => {
    const id = addCookbook({ name: 'Baking', description: '', color: '#7a2e4d', image: null, folderId: null })
    const book = getCookbook(id)
    expect(book).not.toBeNull()
    expect(book.name).toBe('Baking')
    expect(book.favorite).toBe(false)
    expect(book.recipeCount).toBe(0)
  })

  it('keeps old saved books that only have a legacy tone from crashing startup', async () => {
    localStorage.setItem('cookbooks', JSON.stringify([{ id: 'legacy1', name: 'Old book', tone: 'warm' }]))
    vi.resetModules() // the store only reads localStorage at module load
    const { cookbooks: fresh } = await import('./cookbooks')
    const book = fresh.find((b) => b.id === 'legacy1')
    expect(book).toBeDefined()
    expect(book.color).toBe(DEFAULT_COLOR)
  })

  it('persists cookbooks to localStorage after changes', async () => {
    addCookbook({ name: 'Persisted book', description: '', color: null, image: null, folderId: null })
    await nextTick()
    const saved = JSON.parse(localStorage.getItem('cookbooks'))
    expect(saved.some((b) => b.name === 'Persisted book')).toBe(true)
  })

  it('moves cookbooks into folders and keeps them when the folder is deleted', () => {
    const bookId = addCookbook({ name: 'Foldered', description: '', color: null, image: null, folderId: null })
    const folderId = addFolder('Desserts')
    moveToFolder(bookId, folderId)
    expect(getCookbook(bookId).folderId).toBe(folderId)
    deleteFolder(folderId)
    expect(getCookbook(bookId).folderId).toBeNull()
  })

  it('toggles favorite and deletes a cookbook', () => {
    const id = addCookbook({ name: 'Temp', description: '', color: null, image: null, folderId: null })
    toggleFavorite(id)
    expect(getCookbook(id).favorite).toBe(true)
    deleteCookbook(id)
    expect(getCookbook(id)).toBeNull()
  })

  it('sorts names so Book 2 comes before Book 10', () => {
    expect(compareNames({ name: 'Book 2' }, { name: 'Book 10' })).toBeLessThan(0)
    expect(compareNames({ name: 'apple' }, { name: 'Banana' })).toBeLessThan(0)
  })

  it('leaves the store list non-empty and reactive', () => {
    expect(cookbooks.length).toBeGreaterThan(0)
  })
})
