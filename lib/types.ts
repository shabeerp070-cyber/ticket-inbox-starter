export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

export type Category = { id: number; slug: string; name: string }

export type Ticket = {
  id: number
  title: string
  status: TicketStatus
  priority: TicketPriority
  team: string
  category: Category
  assignee: { id: number; name: string } | null
  createdAt: string
  updatedAt: string
}

export type TicketDetail = Ticket & { description: string }

export type TicketSummary = Pick<Ticket, 'id' | 'title' | 'status'>

export type TicketPage = { items: Ticket[]; nextCursor: number | null }

export type User = { id: number; email: string; name: string; role: 'agent' | 'viewer'; team: string }
