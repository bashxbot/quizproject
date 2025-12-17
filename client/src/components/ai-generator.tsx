import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, RefreshCw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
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
  const { setCode, updateOption, setSelectedLanguage, options } = useQuizStore();
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedLang, setSelectedLang] = useState<Language>(AI_SUPPORTED_LANGUAGES[0]);
  const [difficulty, setDifficulty] = useState(3);
  const [topic, setTopic] = useState('');
  const [questionCount, setQuestionCount] = useState(1);
  const [generatedQuizzes, setGeneratedQuizzes] = useState<GeneratedQuiz[]>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setShowExplanation(false);
    
    try {
      const response = await apiRequest('/api/generate-quiz', {
        method: 'POST',
        body: JSON.stringify({
          language: selectedLang.name,
          difficulty,
          topic: topic.trim() || undefined,
          count: questionCount,
        }),
      });

      const data = response as { quizzes: GeneratedQuiz[] };
      
      if (data.quizzes && data.quizzes.length > 0) {
        setGeneratedQuizzes(data.quizzes);
        setCurrentQuizIndex(0);
        applyQuiz(data.quizzes[0]);

        toast({
          title: 'Quiz Generated',
          description: `${data.quizzes.length} question${data.quizzes.length > 1 ? 's' : ''} ready (Difficulty ${difficulty}/5)`,
        });
      }
    } catch (error) {
      console.error('Generation error:', error);
      const message = error instanceof Error ? error.message : 'Failed to generate quiz';
      
      if (message.includes('Rate limit')) {
        toast({
          title: 'Rate Limited',
          description: message,
          variant: 'destructive',
        });
      } else if (message.includes('API key')) {
        toast({
          title: 'API Key Missing',
          description: 'Please add your Gemini API key to use this feature.',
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

  const applyQuiz = (quiz: GeneratedQuiz) => {
    setCode(quiz.code);
    setSelectedLanguage(selectedLang);
    
    quiz.options.forEach((optValue, index) => {
      if (options[index]) {
        updateOption(options[index].id, optValue);
      }
    });
  };

  const handlePrevQuiz = () => {
    if (currentQuizIndex > 0) {
      const newIndex = currentQuizIndex - 1;
      setCurrentQuizIndex(newIndex);
      applyQuiz(generatedQuizzes[newIndex]);
      setShowExplanation(false);
    }
  };

  const handleNextQuiz = () => {
    if (currentQuizIndex < generatedQuizzes.length - 1) {
      const newIndex = currentQuizIndex + 1;
      setCurrentQuizIndex(newIndex);
      applyQuiz(generatedQuizzes[newIndex]);
      setShowExplanation(false);
    }
  };

  const handleRegenerateOne = async () => {
    setIsGenerating(true);
    setShowExplanation(false);
    
    try {
      const response = await apiRequest('/api/generate-quiz', {
        method: 'POST',
        body: JSON.stringify({
          language: selectedLang.name,
          difficulty,
          topic: topic.trim() || undefined,
          count: 1,
        }),
      });

      const data = response as { quizzes: GeneratedQuiz[] };
      
      if (data.quizzes && data.quizzes.length > 0) {
        const newQuiz = data.quizzes[0];
        const updatedQuizzes = [...generatedQuizzes];
        updatedQuizzes[currentQuizIndex] = newQuiz;
        setGeneratedQuizzes(updatedQuizzes);
        applyQuiz(newQuiz);

        toast({
          title: 'Question Regenerated',
          description: 'New question ready',
        });
      }
    } catch (error) {
      console.error('Regeneration error:', error);
      toast({
        title: 'Regeneration Failed',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const difficultyInfo = DIFFICULTY_LABELS[difficulty];
  const currentQuiz = generatedQuizzes[currentQuizIndex];

  return (
    <Card className="border-border/50 bg-gradient-to-br from-purple-500/5 to-pink-500/5 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-purple-500" />
          AI Quiz Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label className="text-sm">Language</Label>
            <Select 
              value={selectedLang.id} 
              onValueChange={(id) => {
                const lang = AI_SUPPORTED_LANGUAGES.find(l => l.id === id);
                if (lang) setSelectedLang(lang);
              }}
            >
              <SelectTrigger className="bg-background/50" data-testid="select-ai-language">
                <SelectValue placeholder="Select language" />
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

          <div className="space-y-2">
            <Label className="text-sm">Questions</Label>
            <Select 
              value={questionCount.toString()} 
              onValueChange={(val) => setQuestionCount(parseInt(val))}
            >
              <SelectTrigger className="bg-background/50" data-testid="select-question-count">
                <SelectValue placeholder="Count" />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 5, 10, 15, 20].map((num) => (
                  <SelectItem key={num} value={num.toString()}>
                    {num} {num === 1 ? 'question' : 'questions'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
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
          disabled={isGenerating}
          className="w-full gap-2 bg-gradient-to-r from-purple-600 to-pink-600 shadow-lg shadow-purple-500/25 transition-all hover:shadow-xl hover:shadow-purple-500/30"
          data-testid="button-generate-quiz"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate {questionCount > 1 ? `${questionCount} Quizzes` : 'Quiz'}
            </>
          )}
        </Button>

        {generatedQuizzes.length > 1 && (
          <div className="flex items-center justify-between rounded-lg border border-border/50 bg-background/50 p-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrevQuiz}
              disabled={currentQuizIndex === 0 || isGenerating}
              data-testid="button-prev-quiz"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground" data-testid="text-quiz-counter">
              Question {currentQuizIndex + 1} of {generatedQuizzes.length}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNextQuiz}
              disabled={currentQuizIndex === generatedQuizzes.length - 1 || isGenerating}
              data-testid="button-next-quiz"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {currentQuiz && (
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
                <div className="mb-2 flex items-center gap-2">
                  <span className="font-medium text-green-500">
                    Correct: {String.fromCharCode(65 + currentQuiz.correctAnswer)}
                  </span>
                  <span className="text-muted-foreground">
                    ({currentQuiz.options[currentQuiz.correctAnswer]})
                  </span>
                </div>
                <p className="text-muted-foreground" data-testid="text-explanation">
                  {currentQuiz.explanation}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRegenerateOne}
                  disabled={isGenerating}
                  className="mt-3 gap-1.5"
                  data-testid="button-regenerate"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate This Question
                </Button>
              </motion.div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}
