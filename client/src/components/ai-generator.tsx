import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Loader2, RefreshCw, ChevronDown, ChevronUp, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useQuizStore } from '@/lib/store';
import { LANGUAGES, type Language } from '@/lib/types';
import { apiRequest } from '@/lib/queryClient';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface GeneratedQuiz {
  code: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const DIFFICULTY_LABELS: Record<number, { label: string; description: string }> = {
  1: { label: 'Beginner', description: 'Basic syntax & variables' },
  2: { label: 'Easy', description: 'Loops & conditionals' },
  3: { label: 'Intermediate', description: 'Arrays & scope' },
  4: { label: 'Advanced', description: 'Closures & async' },
  5: { label: 'Expert', description: 'Edge cases & gotchas' },
};

const AI_SUPPORTED_LANGUAGES = LANGUAGES.filter(lang => 
  ['javascript', 'python', 'java', 'cpp', 'typescript', 'c', 'csharp', 'go', 'rust', 'ruby'].includes(lang.id)
);

export function AIGenerator() {
  const { toast } = useToast();
  const { setCode, setOptions, setSelectedLanguage } = useQuizStore();
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedLang, setSelectedLang] = useState<Language>(AI_SUPPORTED_LANGUAGES[0]);
  const [difficulty, setDifficulty] = useState(3);
  const [topic, setTopic] = useState('');
  const [generatedQuiz, setGeneratedQuiz] = useState<GeneratedQuiz | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [useRandomLanguage, setUseRandomLanguage] = useState(true);
  const [cooldownTime, setCooldownTime] = useState(0);

  useEffect(() => {
    if (cooldownTime <= 0) return;
    const timer = setTimeout(() => setCooldownTime(cooldownTime - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldownTime]);

  const generateId = () => Math.random().toString(36).substring(2, 9);
  
  const getRandomLanguage = () => {
    const randomIndex = Math.floor(Math.random() * AI_SUPPORTED_LANGUAGES.length);
    return AI_SUPPORTED_LANGUAGES[randomIndex];
  };
  
  const applyQuiz = (quiz: GeneratedQuiz, language: Language) => {
    setCode(quiz.code);
    setSelectedLanguage(language);
    
    // Create new options array with exact number of options from quiz
    const newOptions = quiz.options.map((value, index) => ({
      id: generateId(),
      letter: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[index],
      value,
    }));
    
    setOptions(newOptions);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setShowExplanation(false);
    
    // Pick random language if checkbox is checked
    const languageToUse = useRandomLanguage ? getRandomLanguage() : selectedLang;
    if (useRandomLanguage) {
      setSelectedLang(languageToUse);
    }
    
    try {
      const response = await apiRequest('POST', '/api/generate-quiz', {
        language: languageToUse.name,
        difficulty,
        topic: topic.trim() || undefined,
        count: 1,
      });

      const data = await response.json() as { quizzes: GeneratedQuiz[] };
      
      if (data.quizzes && data.quizzes.length > 0) {
        const quiz = data.quizzes[0];
        setGeneratedQuiz(quiz);
        applyQuiz(quiz, languageToUse);
        setCooldownTime(20);

        toast({
          title: 'Quiz Generated',
          description: `${languageToUse.name} question ready (Difficulty ${difficulty}/5)`,
        });
      }
    } catch (error: any) {
      console.error('Generation error:', error);
      setCooldownTime(20);
      
      // Try to extract message from error response
      let message = 'Failed to generate quiz';
      if (error?.message) {
        message = error.message;
      }
      
      if (message.includes('Rate limit') || message.includes('quota')) {
        toast({
          title: 'Rate Limited',
          description: 'API quota exceeded. Please try again later.',
          variant: 'destructive',
        });
      } else if (message.includes('API key') || message.includes('configured')) {
        toast({
          title: 'API Key Issue',
          description: 'Please check your Gemini API key configuration.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Generation Failed',
          description: message,
          variant: 'destructive',
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    setIsGenerating(true);
    setShowExplanation(false);
    
    // Pick random language if checkbox is checked
    const languageToUse = useRandomLanguage ? getRandomLanguage() : selectedLang;
    if (useRandomLanguage) {
      setSelectedLang(languageToUse);
    }
    
    try {
      const response = await apiRequest('POST', '/api/generate-quiz', {
        language: languageToUse.name,
        difficulty,
        topic: topic.trim() || undefined,
        count: 1,
      });

      const data = await response.json() as { quizzes: GeneratedQuiz[] };
      
      if (data.quizzes && data.quizzes.length > 0) {
        const quiz = data.quizzes[0];
        setGeneratedQuiz(quiz);
        applyQuiz(quiz, languageToUse);
        setCooldownTime(20);

        toast({
          title: 'Question Regenerated',
          description: `${languageToUse.name} question ready`,
        });
      }
    } catch (error: any) {
      console.error('Regeneration error:', error);
      setCooldownTime(20);
      
      let message = 'Please try again.';
      if (error?.message) {
        message = error.message;
      }
      
      if (message.includes('quota')) {
        message = 'API quota exceeded. Please try again later.';
      }
      
      toast({
        title: 'Regeneration Failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const difficultyInfo = DIFFICULTY_LABELS[difficulty];

  return (
    <Card className="border-border/50 bg-gradient-to-br from-purple-500/5 to-pink-500/5 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-purple-500" />
          AI Quiz Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Checkbox 
            id="useRandomLanguage" 
            checked={useRandomLanguage} 
            onCheckedChange={(checked) => setUseRandomLanguage(checked === true)}
            data-testid="checkbox-random-language"
          />
          <Label htmlFor="useRandomLanguage" className="text-sm flex items-center gap-1.5 cursor-pointer">
            <Shuffle className="h-3.5 w-3.5 text-purple-500" />
            Use random language
          </Label>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Language</Label>
          <Select 
            value={selectedLang.id} 
            onValueChange={(id) => {
              const lang = AI_SUPPORTED_LANGUAGES.find(l => l.id === id);
              if (lang) {
                setSelectedLang(lang);
                setUseRandomLanguage(false);
              }
            }}
          >
            <SelectTrigger className="bg-background/50" data-testid="select-ai-language">
              <SelectValue>
                <div className="flex items-center gap-2">
                  <img src={selectedLang.icon} alt={selectedLang.name} className="h-4 w-4" />
                  {selectedLang.name}
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {AI_SUPPORTED_LANGUAGES.map((lang) => (
                <SelectItem key={lang.id} value={lang.id}>
                  <div className="flex items-center gap-2">
                    <img src={lang.icon} alt={lang.name} className="h-4 w-4" />
                    {lang.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm">Difficulty</Label>
            <span className="text-xs font-medium text-purple-500" data-testid="text-difficulty-label">
              {difficultyInfo.label} ({difficulty}/5)
            </span>
          </div>
          <Slider
            value={[difficulty]}
            onValueChange={([val]) => setDifficulty(val)}
            min={1}
            max={5}
            step={1}
            className="py-2"
            data-testid="slider-difficulty"
          />
          <p className="text-xs text-muted-foreground" data-testid="text-difficulty-description">
            {difficultyInfo.description}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="topic" className="text-sm">Topic (optional)</Label>
          <Input
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., recursion, closures, type coercion"
            className="bg-background/50"
            data-testid="input-topic"
          />
        </div>

        <Button
          onClick={handleGenerate}
          disabled={isGenerating || cooldownTime > 0}
          className="w-full gap-2 bg-gradient-to-r from-purple-600 to-pink-600 shadow-lg shadow-purple-500/25 transition-all hover:shadow-xl hover:shadow-purple-500/30"
          data-testid="button-generate-quiz"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : cooldownTime > 0 ? (
            <>
              <Sparkles className="h-4 w-4" />
              Wait {cooldownTime}s
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Quiz
            </>
          )}
        </Button>

        {generatedQuiz && (
          <Collapsible open={showExplanation} onOpenChange={setShowExplanation}>
            <CollapsibleTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="w-full gap-2 text-muted-foreground"
                data-testid="button-toggle-explanation"
              >
                {showExplanation ? (
                  <>
                    <ChevronUp className="h-4 w-4" />
                    Hide Answer
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Show Answer
                  </>
                )}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 rounded-lg border border-border/50 bg-background/50 p-3 text-sm"
              >
                <div className="mb-2 flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-green-500">
                    Correct: {String.fromCharCode(65 + generatedQuiz.correctAnswer)}
                  </span>
                  <span className="text-muted-foreground">
                    ({generatedQuiz.options[generatedQuiz.correctAnswer]})
                  </span>
                </div>
                <p className="text-muted-foreground" data-testid="text-explanation">
                  {generatedQuiz.explanation}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRegenerate}
                  disabled={isGenerating}
                  className="mt-3 gap-1.5"
                  data-testid="button-regenerate"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate Question
                </Button>
              </motion.div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}
