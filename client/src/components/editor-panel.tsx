import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Type, Code2, ListOrdered, Settings, Download, FileText, Trash2, Video, Send } from 'lucide-react';
import { SiInstagram } from 'react-icons/si';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuizStore } from '@/lib/store';
import { TEMPLATES } from '@/lib/templates';
import { ASPECT_RATIOS, type AspectRatio } from '@/lib/types';
import { LanguageSelector } from './language-selector';
import { AIGenerator } from './ai-generator';
import { cn } from '@/lib/utils';

interface EditorPanelProps {
  onExport: () => void;
  isExporting: boolean;
  onExportVideo: () => void;
  isExportingVideo: boolean;
  onPostInstagram: () => void;
  isPostingInstagram: boolean;
  postingProgress?: number;
}

export function EditorPanel({ onExport, isExporting, onExportVideo, isExportingVideo, onPostInstagram, isPostingInstagram, postingProgress = 0 }: EditorPanelProps) {
  const {
    title,
    setTitle,
    code,
    setCode,
    options,
    addOption,
    removeOption,
    updateOption,
    handle,
    setHandle,
    showHandle,
    setShowHandle,
    selectedTemplate,
    setSelectedTemplate,
    aspectRatio,
    setAspectRatio,
  } = useQuizStore();

  return (
    <motion.div 
      className="flex flex-col gap-4 p-4 lg:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <AIGenerator />

      <ContentCard
        title={title}
        setTitle={setTitle}
        code={code}
        setCode={setCode}
      />

      <OptionsCard
        options={options}
        addOption={addOption}
        removeOption={removeOption}
        updateOption={updateOption}
      />

      <CustomizationCard
        handle={handle}
        setHandle={setHandle}
        showHandle={showHandle}
        setShowHandle={setShowHandle}
      />

      <ExportCard
        selectedTemplate={selectedTemplate}
        setSelectedTemplate={setSelectedTemplate}
        aspectRatio={aspectRatio}
        setAspectRatio={setAspectRatio}
        onExport={onExport}
        isExporting={isExporting}
        onExportVideo={onExportVideo}
        postingProgress={postingProgress}
        isExportingVideo={isExportingVideo}
        onPostInstagram={onPostInstagram}
        isPostingInstagram={isPostingInstagram}
      />
    </motion.div>
  );
}

interface ContentCardProps {
  title: string;
  setTitle: (title: string) => void;
  code: string;
  setCode: (code: string) => void;
}

function ContentCard({ title, setTitle, code, setCode }: ContentCardProps) {
  const lineCount = code.split('\n').length;
  const charCount = code.length;

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-4 w-4 text-primary" />
          Content
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title" className="flex items-center gap-2 text-sm">
            <Type className="h-3.5 w-3.5 text-muted-foreground" />
            Title
          </Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="WHAT IS THE OUTPUT?"
            className="bg-background/50"
            data-testid="input-title"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="code" className="flex items-center gap-2 text-sm">
              <Code2 className="h-3.5 w-3.5 text-muted-foreground" />
              Code
            </Label>
            <span className="text-xs text-muted-foreground" data-testid="text-code-stats">
              {lineCount} lines, {charCount} chars
            </span>
          </div>
          <div className="relative">
            <Textarea
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter your code here..."
              className="min-h-[160px] resize-none bg-background/50 font-mono text-sm"
              data-testid="textarea-code"
            />
            {code && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-2 h-7 w-7 opacity-60 hover:opacity-100"
                onClick={() => setCode('')}
                data-testid="button-clear-code"
                aria-label="Clear code"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface OptionsCardProps {
  options: { id: string; letter: string; value: string }[];
  addOption: () => void;
  removeOption: (id: string) => void;
  updateOption: (id: string, value: string) => void;
}

function OptionsCard({ options, addOption, removeOption, updateOption }: OptionsCardProps) {
  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <ListOrdered className="h-4 w-4 text-primary" />
            Options
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={addOption}
            disabled={options.length >= 26}
            className="h-8 gap-1.5"
            data-testid="button-add-option"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <AnimatePresence mode="popLayout">
          {options.map((option, index) => (
            <motion.div
              key={option.id}
              className="flex items-center gap-2"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              layout
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-sm font-semibold text-primary">
                {option.letter}
              </span>
              <Input
                value={option.value}
                onChange={(e) => updateOption(option.id, e.target.value)}
                placeholder={`Option ${option.letter}`}
                className="h-9 flex-1 bg-background/50"
                data-testid={`input-option-${option.letter.toLowerCase()}`}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeOption(option.id)}
                disabled={options.length <= 2}
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                data-testid={`button-remove-option-${option.letter.toLowerCase()}`}
                aria-label={`Remove option ${option.letter}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </motion.div>
          ))}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

interface CustomizationCardProps {
  handle: string;
  setHandle: (handle: string) => void;
  showHandle: boolean;
  setShowHandle: (show: boolean) => void;
}

function CustomizationCard({ handle, setHandle, showHandle, setShowHandle }: CustomizationCardProps) {
  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Settings className="h-4 w-4 text-primary" />
          Customization
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <Label className="text-sm">Programming Language</Label>
          <LanguageSelector />
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-border/50 bg-background/30 p-3">
          <div className="flex-1 space-y-1">
            <Label htmlFor="handle" className="text-sm">Handle / Watermark</Label>
            <Input
              id="handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@yourhandle"
              disabled={!showHandle}
              className="h-8 bg-background/50"
              data-testid="input-handle"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="show-handle" className="text-xs text-muted-foreground">Show</Label>
            <Switch
              id="show-handle"
              checked={showHandle}
              onCheckedChange={setShowHandle}
              data-testid="switch-show-handle"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface ExportCardProps {
  selectedTemplate: string;
  setSelectedTemplate: (template: string) => void;
  aspectRatio: AspectRatio;
  setAspectRatio: (ratio: AspectRatio) => void;
  onExport: () => void;
  isExporting: boolean;
  onExportVideo: () => void;
  isExportingVideo: boolean;
  onPostInstagram: () => void;
  isPostingInstagram: boolean;
  postingProgress?: number;
}

function ExportCard({
  selectedTemplate,
  setSelectedTemplate,
  aspectRatio,
  setAspectRatio,
  onExport,
  isExporting,
  onExportVideo,
  isExportingVideo,
  onPostInstagram,
  isPostingInstagram,
  postingProgress = 0,
}: ExportCardProps) {
  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Download className="h-4 w-4 text-primary" />
          Export
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label className="text-sm">Template</Label>
          <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
            <SelectTrigger className="bg-background/50" data-testid="select-template">
              <SelectValue placeholder="Choose a template" />
            </SelectTrigger>
            <SelectContent>
              {TEMPLATES.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Aspect Ratio</Label>
          <div className="flex gap-2">
            {ASPECT_RATIOS.map((ratio) => (
              <Button
                key={ratio.value}
                variant={aspectRatio === ratio.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setAspectRatio(ratio.value)}
                className={cn(
                  'flex-1',
                  aspectRatio === ratio.value && 'shadow-md shadow-primary/25'
                )}
                data-testid={`button-ratio-${ratio.value.replace(':', '-')}`}
              >
                {ratio.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            onClick={onExport}
            disabled={isExporting || isExportingVideo}
            className="w-full gap-2 bg-gradient-to-r from-primary to-purple-600 shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30"
            size="lg"
            data-testid="button-download"
          >
            {isExporting ? (
              <>
                <motion.div
                  className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
                Generating...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download PNG
              </>
            )}
          </Button>

          <Button
            onClick={onExportVideo}
            disabled={isExporting || isExportingVideo}
            variant="outline"
            className="w-full gap-2"
            size="lg"
            data-testid="button-download-video"
          >
            {isExportingVideo ? (
              <>
                <motion.div
                  className="h-4 w-4 rounded-full border-2 border-primary/30 border-t-primary"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
                Creating Video...
              </>
            ) : (
              <>
                <Video className="h-4 w-4" />
                Download Video
              </>
            )}
          </Button>

          <div className="space-y-2">
            <Button
              onClick={onPostInstagram}
              disabled={isExporting || isExportingVideo || isPostingInstagram}
              variant="outline"
              className="w-full gap-2 border-pink-500/50 text-pink-600 hover:bg-pink-500/10 hover:text-pink-500"
              size="lg"
              data-testid="button-post-instagram"
              title="Instagram posting requires Business Account ID configuration"
            >
              {isPostingInstagram ? (
                <>
                  <motion.div
                    className="h-4 w-4 rounded-full border-2 border-pink-500/30 border-t-pink-500"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  />
                  Posting to Instagram... {postingProgress > 0 && `${Math.round(postingProgress)}%`}
                </>
              ) : (
                <>
                  <SiInstagram className="h-4 w-4" />
                  Post to Instagram
                </>
              )}
            </Button>
            {isPostingInstagram && postingProgress > 0 && (
              <motion.div
                className="h-1 bg-pink-500/20 rounded-full overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="h-full bg-gradient-to-r from-pink-500 to-pink-400"
                  initial={{ width: '0%' }}
                  animate={{ width: `${postingProgress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </motion.div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
