// src/lib/sanity.ts
import { createClient } from 'next-sanity'

export const client = createClient({
  projectId: 'jbaxg6pb',
  dataset: 'production',
  apiVersion: '2021-10-21', // Gunakan versi stabil ini
  useCdn: false, // Wajib false untuk data real-time
  perspective: 'published',
})