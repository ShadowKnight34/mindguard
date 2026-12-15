import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Brain, Target, Users, TrendingUp, Shield, Sparkles, Heart, Globe } from 'lucide-react';

export function About() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <div className="flex justify-center">
          <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-4 rounded-2xl">
            <Brain className="w-12 h-12 text-white" />
          </div>
        </div>
        <h1 className="text-4xl font-bold text-gray-900">MindGuard</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          AI-Powered Early Stress Detection and Community-Based Mental Health Support Platform
        </p>
      </div>

      {/* Problem Statement */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-red-600" />
            The Problem
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-gray-700">
          <p>
            Mental health issues such as stress, anxiety, and burnout are increasingly common, especially among 
            students and young adults. Many individuals experience emotional distress but do not seek help early 
            due to lack of awareness, stigma, or limited access to mental health services.
          </p>
          <p>
            Existing solutions like meditation apps (Headspace, Calm) mainly focus on relaxation but do not 
            actively detect early signs of mental health risk. As a result, stress often goes unnoticed until 
            it becomes severe.
          </p>
        </CardContent>
      </Card>

      {/* Solution */}
      <Card className="border-purple-200 bg-purple-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            Our Solution
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-gray-700">
          <p>
            <strong>MindGuard</strong> is an AI-powered platform that focuses on <strong>early detection and 
            intervention</strong>, rather than just passive tracking.
          </p>
          <p>
            Users perform daily check-ins by selecting their mood and writing a reflection. The system uses 
            AI-based sentiment analysis to evaluate emotional patterns and calculate stress levels over time.
          </p>
          <p>
            When risk is detected, the system provides personalized coping strategies, early warnings, and 
            direct links to support services including the Malaysian Mental Health Association.
          </p>
        </CardContent>
      </Card>

      {/* Key Features */}
      <Card>
        <CardHeader>
          <CardTitle>Key Features</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50">
              <Brain className="w-5 h-5 text-blue-600 mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900">AI Sentiment Analysis</h4>
                <p className="text-sm text-gray-600">Advanced NLP to detect stress patterns</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-purple-50">
              <TrendingUp className="w-5 h-5 text-purple-600 mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900">Pattern Detection</h4>
                <p className="text-sm text-gray-600">Early warning system for mental health risks</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-pink-50">
              <Heart className="w-5 h-5 text-pink-600 mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900">Personalized Support</h4>
                <p className="text-sm text-gray-600">Tailored coping strategies based on stress level</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-green-50">
              <Globe className="w-5 h-5 text-green-600 mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900">Localized Resources</h4>
                <p className="text-sm text-gray-600">Direct links to Malaysian mental health services</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* USP */}
      <Card className="border-pink-200 bg-pink-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-pink-600" />
            What Makes Us Different
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-pink-500" />
            <p className="text-gray-700"><strong>Early Risk Detection</strong> - Not just tracking, but prevention</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-pink-500" />
            <p className="text-gray-700"><strong>Pattern-based Analysis</strong> - Tracks trends over time</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-pink-500" />
            <p className="text-gray-700"><strong>Local Support Integration</strong> - Connected to Malaysian organizations</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-pink-500" />
            <p className="text-gray-700"><strong>Community Focus</strong> - Building resilience, not just individual use</p>
          </div>
        </CardContent>
      </Card>

      {/* Target Users */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            Who We Serve
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            <li className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-gray-700">Students facing academic pressure</span>
            </li>
            <li className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-gray-700">Young professionals experiencing burnout</span>
            </li>
            <li className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-gray-700">Individuals seeking anonymous mental health support</span>
            </li>
            <li className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-gray-700">Communities with limited access to mental health services</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Impact */}
      <Card className="border-green-200 bg-green-50">
        <CardHeader>
          <CardTitle>Expected Impact</CardTitle>
          <CardDescription>Shifting mental healthcare from reactive → preventive</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="p-3 bg-white rounded-lg">
              <p className="text-sm text-gray-700">✓ Reduce risk of severe mental health conditions</p>
            </div>
            <div className="p-3 bg-white rounded-lg">
              <p className="text-sm text-gray-700">✓ Encourage early help-seeking behavior</p>
            </div>
            <div className="p-3 bg-white rounded-lg">
              <p className="text-sm text-gray-700">✓ Improve emotional awareness</p>
            </div>
            <div className="p-3 bg-white rounded-lg">
              <p className="text-sm text-gray-700">✓ Strengthen community support systems</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Technology */}
      <Card>
        <CardHeader>
          <CardTitle>Technology Stack</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {['AI/NLP Sentiment Analysis', 'React', 'TypeScript', 'Recharts', 'Tailwind CSS', 'Local Storage'].map((tech) => (
              <span key={tech} className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                {tech}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Footer Note */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4 text-center">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> This is a demonstration platform. In production, we would collaborate with 
            mental health professionals to ensure recommendations are safe and accurate, and integrate with 
            organizations like the Malaysian Mental Health Association for verified support resources.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
