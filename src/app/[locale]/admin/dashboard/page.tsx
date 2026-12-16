'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Download, Users, BookOpen, CheckCircle } from 'lucide-react'
import Link from 'next/link'

interface Student {
  id: string
  matricule: string
  firstName: string
  lastName: string
  email: string
  batch: string
  createdAt: string
}

export default function AdminDashboard() {
  const [students, setStudents] = useState<Student[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [batch, setBatch] = useState<string>('B1')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchStudents()
  }, [batch])

  const fetchStudents = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/admin/students?batch=${batch}`)
      if (response.ok) {
        const data = await response.json()
        setStudents(data.students)
      }
    } catch (error) {
      console.error('Failed to fetch students:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredStudents = students.filter(
    student =>
      student.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.matricule.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="from-background to-background/95 min-h-screen bg-gradient-to-br">
      {/* Header */}
      <header className="border-border/50 bg-card/50 sticky top-0 z-40 border-b backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-muted-foreground mt-1 text-sm">
                Manage students and projects
              </p>
            </div>
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Stats Grid */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="border-border/50 bg-card/30 rounded-xl border p-6 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-lg">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">Total Students</p>
                <p className="text-2xl font-bold">{students.length}</p>
              </div>
            </div>
          </div>

          <div className="border-border/50 bg-card/30 rounded-xl border p-6 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              <div className="bg-accent/10 text-accent flex h-12 w-12 items-center justify-center rounded-lg">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">Active Projects</p>
                <p className="text-2xl font-bold">0</p>
              </div>
            </div>
          </div>

          <div className="border-border/50 bg-card/30 rounded-xl border p-6 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-500/10 text-green-500">
                <CheckCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">
                  Completed Projects
                </p>
                <p className="text-2xl font-bold">0</p>
              </div>
            </div>
          </div>
        </div>

        {/* Students Section */}
        <div className="space-y-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold">Students</h2>
              <p className="text-muted-foreground text-sm">
                Manage all students and their information
              </p>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Link href="/admin/students/new" className="w-full sm:w-auto">
                <Button className="w-full gap-2 sm:w-auto">
                  <Plus className="h-4 w-4" />
                  Add Student
                </Button>
              </Link>
              <Button variant="outline" size="icon">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Batch Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Batch:</span>
            {['B1', 'B2', 'B3'].map(b => (
              <Button
                key={b}
                variant={batch === b ? 'default' : 'outline'}
                size="sm"
                onClick={() => setBatch(b)}
              >
                {b}
              </Button>
            ))}
          </div>

          {/* Search Bar */}
          <Input
            placeholder="Search by name or matricule..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="max-w-md"
          />

          {/* Students Table */}
          <div className="border-border/50 overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-card/50 border-border/50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold">
                      Matricule
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">
                      Batch
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">
                      Joined
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border/50 divide-y">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="text-muted-foreground px-6 py-8 text-center"
                      >
                        Loading students...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="text-muted-foreground px-6 py-8 text-center"
                      >
                        No students found
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map(student => (
                      <tr
                        key={student.id}
                        className="hover:bg-card/30 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <span className="text-primary font-mono font-semibold">
                            {student.matricule}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium">
                            {student.firstName} {student.lastName}
                          </div>
                        </td>
                        <td className="text-muted-foreground px-6 py-4 text-sm">
                          {student.email || '—'}
                        </td>
                        <td className="px-6 py-4 text-sm">{student.batch}</td>
                        <td className="text-muted-foreground px-6 py-4 text-sm">
                          {new Date(student.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/admin/students/${student.id}`}>
                              View
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
