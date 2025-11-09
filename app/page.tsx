'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertCircle, Copy, ExternalLink, Settings, Zap, TrendingUp, Award } from 'lucide-react'
import { cn } from '@/lib/utils'

interface GrowthIdea {
  idea_id: string
  headline: string
  category: 'Brand' | 'Brand+Conversion' | 'Conversion'
  description: string
  inspiration_sources: string[]
  execution_steps: string[]
  expected_impact: string
  key_tactics: string[]
  resources_needed: string[]
  success_probability: string
  competitive_advantage: string
}

interface GeneratedIdeas {
  id: string
  timestamp: string
  ideas: GrowthIdea[]
  research_summary: string
}

interface ErrorState {
  message: string
  timestamp: string
}

export default function HomePage() {
  const [slackChannel, setSlackChannel] = useState('growth-ideas')
  const [isGenerating, setIsGenerating] = useState(false)
  const [currentIdeas, setCurrentIdeas] = useState<GrowthIdea[] | null>(null)
  const [researchSummary, setResearchSummary] = useState('')
  const [history, setHistory] = useState<GeneratedIdeas[]>([])
  const [error, setError] = useState<ErrorState | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [tempSlackChannel, setTempSlackChannel] = useState(slackChannel)
  const [loadingPhase, setLoadingPhase] = useState<'trends' | 'platforms' | 'historical' | null>(null)

  // Load history from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem('growthIdeasHistory')
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory))
      } catch (e) {
        console.error('Failed to load history:', e)
      }
    }
  }, [])

  const saveToHistory = (ideas: GrowthIdea[], summary: string) => {
    const newEntry: GeneratedIdeas = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      ideas,
      research_summary: summary,
    }
    const updated = [newEntry, ...history.slice(0, 9)]
    setHistory(updated)
    localStorage.setItem('growthIdeasHistory', JSON.stringify(updated))
  }

  const generateIdeas = async () => {
    setIsGenerating(true)
    setError(null)
    setCurrentIdeas(null)
    setResearchSummary('')

    try {
      // Simulate research phases
      const phases: Array<'trends' | 'platforms' | 'historical'> = ['trends', 'platforms', 'historical']
      for (const phase of phases) {
        setLoadingPhase(phase)
        await new Promise(resolve => setTimeout(resolve, 800))
      }

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate 3-4 viral-worthy LinkedIn growth ideas. Return a JSON object with:
          - status: "success"
          - research_summary: brief overview of research findings
          - growth_ideas: array of ideas with fields: idea_id, headline, category (Brand/Brand+Conversion/Conversion), description, inspiration_sources (array), execution_steps (array of 4-5 steps), expected_impact, key_tactics (array), resources_needed (array), success_probability, competitive_advantage
          - synthesis_notes: insights from combining trends, platform strategies, and historical campaigns
          - ready_for_slack: true
          - metadata: {timestamp, idea_count}

          Ensure ideas are actionable, backed by current viral trends and proven strategies, and categorized appropriately.`,
          agent_id: '68fd263d71c6b27d6c8eb80f',
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const response_data = typeof data.response === 'string' ? JSON.parse(data.response) : data.response

        const ideas = response_data.growth_ideas || []
        const summary = response_data.research_summary || 'Growth strategy research completed'

        setCurrentIdeas(ideas)
        setResearchSummary(summary)
        saveToHistory(ideas, summary)

        // Send to Slack if enabled
        if (slackChannel) {
          await sendToSlack(ideas, summary)
        }
      } else {
        setError({
          message: 'Failed to generate ideas. Please try again.',
          timestamp: new Date().toISOString(),
        })
      }
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : 'An error occurred while generating ideas',
        timestamp: new Date().toISOString(),
      })
    } finally {
      setIsGenerating(false)
      setLoadingPhase(null)
    }
  }

  const sendToSlack = async (ideas: GrowthIdea[], summary: string) => {
    try {
      const message = formatSlackMessage(ideas, summary)
      await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Send this message to Slack channel #${slackChannel}: ${message}`,
          agent_id: '68fd263d71c6b27d6c8eb80f',
        }),
      })
    } catch (err) {
      console.error('Failed to send to Slack:', err)
    }
  }

  const formatSlackMessage = (ideas: GrowthIdea[], summary: string): string => {
    const ideasList = ideas.map(idea => `• [${idea.category}] ${idea.headline}`).join('\n')
    return `Growth Strategy Update\n${ideasList}\n\nResearch: ${summary}`
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Brand':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30'
      case 'Brand+Conversion':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30'
      case 'Conversion':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/30'
    }
  }

  const saveSettings = () => {
    setSlackChannel(tempSlackChannel)
    setSettingsOpen(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold">Growth Ideas Engine</h1>
          </div>
          <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" className="border-gray-700 hover:bg-gray-800">
                <Settings className="w-4 h-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-gray-900 border-gray-800">
              <DialogTitle>Settings</DialogTitle>
              <DialogDescription className="text-gray-400">Configure your Slack integration</DialogDescription>
              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="slack-channel" className="text-gray-300">Slack Channel</Label>
                  <Input
                    id="slack-channel"
                    placeholder="growth-ideas"
                    value={tempSlackChannel}
                    onChange={e => setTempSlackChannel(e.target.value)}
                    className="bg-gray-800 border-gray-700 text-white mt-2"
                  />
                </div>
                <Button onClick={saveSettings} className="w-full bg-blue-600 hover:bg-blue-700">
                  Save Settings
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex gap-8">
          {/* Main Content */}
          <div className="flex-1">
            {/* Hero Section */}
            {!currentIdeas && (
              <Card className="bg-gradient-to-br from-blue-900/40 to-purple-900/40 border-blue-500/30 mb-8 overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                <CardHeader className="relative">
                  <CardTitle className="text-3xl font-bold mb-2">Discover Viral Growth Ideas</CardTitle>
                  <CardDescription className="text-gray-300 text-base">
                    Get 3-4 researched, actionable growth strategies delivered to Slack in minutes. Powered by trending content, proven tactics, and historical campaign analysis.
                  </CardDescription>
                </CardHeader>
                <CardContent className="relative">
                  <Button
                    onClick={generateIdeas}
                    disabled={isGenerating}
                    className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-6 px-8 text-lg rounded-lg shadow-lg shadow-blue-500/50 w-full transition-all duration-300 hover:shadow-blue-500/70 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Zap className="w-5 h-5 mr-2" />
                    {isGenerating ? 'Generating Ideas...' : 'Generate Growth Ideas'}
                  </Button>
                  {isGenerating && loadingPhase && (
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                        <span className="text-sm text-gray-300">
                          {loadingPhase === 'trends' && 'Researching trending content...'}
                          {loadingPhase === 'platforms' && 'Analyzing platform strategies...'}
                          {loadingPhase === 'historical' && 'Reviewing historical campaigns...'}
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Error State */}
            {error && (
              <Card className="bg-red-900/20 border-red-500/30 mb-8">
                <CardContent className="pt-6">
                  <div className="flex gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-red-300 font-medium">{error.message}</p>
                      <Button
                        onClick={generateIdeas}
                        variant="outline"
                        size="sm"
                        className="mt-3 border-red-500/30 hover:bg-red-900/20 text-red-300"
                      >
                        Try Again
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Ideas Grid */}
            {currentIdeas && currentIdeas.length > 0 && (
              <>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold mb-2">Your Growth Ideas</h2>
                  <p className="text-gray-400">{researchSummary}</p>
                </div>

                <div className="space-y-4">
                  {currentIdeas.map(idea => (
                    <Card key={idea.idea_id} className="bg-gray-800/50 border-gray-700 hover:border-gray-600 transition-colors">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <Badge className={cn('border', getCategoryColor(idea.category))}>
                                {idea.category}
                              </Badge>
                              {idea.success_probability === 'High' && (
                                <Badge variant="outline" className="border-green-500/30 text-green-300">
                                  <Award className="w-3 h-3 mr-1" />
                                  High Success Rate
                                </Badge>
                              )}
                            </div>
                            <CardTitle className="text-xl">{idea.headline}</CardTitle>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => copyToClipboard(idea.headline)}
                            className="text-gray-400 hover:text-white hover:bg-gray-700"
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardHeader>

                      <CardContent>
                        <div className="space-y-4">
                          <p className="text-gray-300">{idea.description}</p>

                          <Accordion type="single" collapsible className="border-0">
                            <AccordionItem value="execution" className="border-t border-gray-700">
                              <AccordionTrigger className="hover:no-underline py-3">
                                <span className="text-sm font-semibold flex items-center gap-2">
                                  <Zap className="w-4 h-4 text-blue-400" />
                                  Execution Steps
                                </span>
                              </AccordionTrigger>
                              <AccordionContent className="pt-4 pb-0">
                                <ol className="space-y-2">
                                  {idea.execution_steps.map((step, idx) => (
                                    <li key={idx} className="flex gap-3 text-sm text-gray-300">
                                      <span className="font-semibold text-blue-400 min-w-6">{idx + 1}.</span>
                                      <span>{step}</span>
                                    </li>
                                  ))}
                                </ol>
                              </AccordionContent>
                            </AccordionItem>

                            <AccordionItem value="inspiration" className="border-t border-gray-700">
                              <AccordionTrigger className="hover:no-underline py-3">
                                <span className="text-sm font-semibold flex items-center gap-2">
                                  <TrendingUp className="w-4 h-4 text-purple-400" />
                                  Inspiration Sources
                                </span>
                              </AccordionTrigger>
                              <AccordionContent className="pt-4 pb-0">
                                <ul className="space-y-2">
                                  {idea.inspiration_sources.map((source, idx) => (
                                    <li key={idx} className="flex items-center gap-2 text-sm text-gray-300">
                                      <ExternalLink className="w-3 h-3 text-gray-500" />
                                      <span>{source}</span>
                                    </li>
                                  ))}
                                </ul>
                              </AccordionContent>
                            </AccordionItem>

                            <AccordionItem value="details" className="border-t border-gray-700">
                              <AccordionTrigger className="hover:no-underline py-3">
                                <span className="text-sm font-semibold">Key Details</span>
                              </AccordionTrigger>
                              <AccordionContent className="pt-4 pb-0 space-y-4">
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-400 mb-2">Expected Impact</h4>
                                  <p className="text-sm text-gray-300">{idea.expected_impact}</p>
                                </div>
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-400 mb-2">Key Tactics</h4>
                                  <div className="flex flex-wrap gap-2">
                                    {idea.key_tactics.map((tactic, idx) => (
                                      <Badge key={idx} variant="outline" className="border-gray-600 text-gray-300 text-xs">
                                        {tactic}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-400 mb-2">Resources Needed</h4>
                                  <ul className="text-sm text-gray-300 space-y-1">
                                    {idea.resources_needed.map((resource, idx) => (
                                      <li key={idx} className="flex items-center gap-2">
                                        <span className="w-1 h-1 bg-gray-500 rounded-full" />
                                        {resource}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-400 mb-2">Competitive Advantage</h4>
                                  <p className="text-sm text-gray-300">{idea.competitive_advantage}</p>
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          </Accordion>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Button onClick={generateIdeas} variant="outline" className="mt-8 w-full border-gray-700 hover:bg-gray-800">
                  Generate New Ideas
                </Button>
              </>
            )}
          </div>

          {/* History Sidebar */}
          <div className="w-80 sticky top-20 h-fit">
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-lg">Idea History</CardTitle>
                <CardDescription className="text-gray-400">Past generated idea sets</CardDescription>
              </CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <p className="text-sm text-gray-400">No ideas generated yet. Click the button to get started!</p>
                ) : (
                  <div className="space-y-3">
                    {history.map(entry => (
                      <button
                        key={entry.id}
                        onClick={() => {
                          setCurrentIdeas(entry.ideas)
                          setResearchSummary(entry.research_summary)
                        }}
                        className="w-full text-left p-3 rounded-lg bg-gray-700/30 hover:bg-gray-700/60 border border-gray-700 transition-colors group"
                      >
                        <p className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors line-clamp-2">
                          {entry.ideas[0]?.headline || 'Untitled'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(entry.timestamp).toLocaleDateString()} {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {entry.ideas.slice(0, 2).map((idea, idx) => (
                            <Badge key={idx} variant="outline" className="border-gray-600 text-gray-300 text-xs">
                              {idea.category}
                            </Badge>
                          ))}
                          {entry.ideas.length > 2 && (
                            <Badge variant="outline" className="border-gray-600 text-gray-300 text-xs">
                              +{entry.ideas.length - 2}
                            </Badge>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Slack Status */}
            <Card className="bg-gray-800/50 border-gray-700 mt-4">
              <CardHeader>
                <CardTitle className="text-sm">Slack Integration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm space-y-2">
                  <p className="text-gray-300">
                    Channel: <span className="font-semibold text-blue-300">#{slackChannel}</span>
                  </p>
                  <p className="text-xs text-gray-400">Ideas will be delivered to this channel automatically.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
