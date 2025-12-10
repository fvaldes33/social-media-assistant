import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { z } from "zod";
import { authMiddleware } from "@/server/middleware/auth";
import {
  getBrandConfigFn,
  updateBrandConfigFn,
} from "@/server/functions/brand-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
  InputGroupText,
} from "@/components/ui/input-group";
import { toast } from "sonner";
import { Loader2, Save, ArrowLeft, X, Plus } from "lucide-react";

export const Route = createFileRoute("/settings")({
  component: Settings,
  server: {
    middleware: [authMiddleware],
  },
  loader: async () => {
    const config = await getBrandConfigFn();
    return { config };
  },
});

// Validation schema
const formSchema = z.object({
  name: z.string().min(1).max(100),
  persona: z.string().min(1).max(500),
  audience: z.string().min(1).max(500),
  voiceAdjectives: z.array(z.string()).min(1),
  contentPillars: z.array(z.string()).min(1),
  topics: z.array(z.string()).min(1),
  bannedPhrases: z.array(z.string()),
  postCountPerDay: z.number().min(1).max(10),
  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  secondaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  tertiaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
});

function Settings() {
  const { config: initialConfig } = Route.useLoaderData();
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm({
    defaultValues: {
      name: initialConfig.name,
      persona: initialConfig.persona,
      audience: initialConfig.audience,
      voiceAdjectives: initialConfig.voiceAdjectives,
      contentPillars: initialConfig.contentPillars,
      topics: initialConfig.topics,
      bannedPhrases: initialConfig.bannedPhrases,
      postCountPerDay: initialConfig.postCountPerDay,
      primaryColor: initialConfig.primaryColor,
      secondaryColor: initialConfig.secondaryColor,
      tertiaryColor: initialConfig.tertiaryColor,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      setIsSaving(true);
      try {
        await updateBrandConfigFn({
          data: {
            name: value.name,
            persona: value.persona,
            audience: value.audience,
            voiceAdjectives: value.voiceAdjectives,
            contentPillars: value.contentPillars,
            topics: value.topics,
            bannedPhrases: value.bannedPhrases,
            postCountPerDay: value.postCountPerDay,
            primaryColor: value.primaryColor,
            secondaryColor: value.secondaryColor,
            tertiaryColor: value.tertiaryColor,
          },
        });
        toast.success("Brand configuration updated!");
      } catch (error) {
        toast.error("Failed to update configuration");
        console.error(error);
      } finally {
        setIsSaving(false);
      }
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b sticky top-0 bg-background z-50">
        <div className="container mx-auto flex h-14 items-center gap-4 px-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-lg font-bold">Brand Settings</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Brand Configuration</CardTitle>
            <CardDescription>
              Configure how AI generates content for your brand. Changes apply
              to new posts only.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              id="brand-config-form"
              onSubmit={(e) => {
                e.preventDefault();
                form.handleSubmit();
              }}
            >
              <Tabs defaultValue="basics" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="basics">Basics</TabsTrigger>
                  <TabsTrigger value="content">Content</TabsTrigger>
                  <TabsTrigger value="rules">Rules</TabsTrigger>
                </TabsList>

                {/* Basics Tab */}
                <TabsContent value="basics" className="mt-4">
                  <FieldGroup>
                    <form.Field
                      name="name"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Brand Name
                            </FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              aria-invalid={isInvalid}
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Field
                      name="persona"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Brand Persona
                            </FieldLabel>
                            <InputGroup>
                              <InputGroupTextarea
                                id={field.name}
                                name={field.name}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                rows={3}
                                className="min-h-20 resize-none"
                                aria-invalid={isInvalid}
                                placeholder="How should your brand sound?"
                              />
                              <InputGroupAddon align="block-end">
                                <InputGroupText className="tabular-nums">
                                  {field.state.value.length}/500 characters
                                </InputGroupText>
                              </InputGroupAddon>
                            </InputGroup>
                            <FieldDescription>
                              Describe your brand's personality and voice
                            </FieldDescription>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Field
                      name="audience"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Target Audience
                            </FieldLabel>
                            <InputGroup>
                              <InputGroupTextarea
                                id={field.name}
                                name={field.name}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                rows={3}
                                className="min-h-20 resize-none"
                                aria-invalid={isInvalid}
                                placeholder="Who are you creating content for?"
                              />
                              <InputGroupAddon align="block-end">
                                <InputGroupText className="tabular-nums">
                                  {field.state.value.length}/500 characters
                                </InputGroupText>
                              </InputGroupAddon>
                            </InputGroup>
                            <FieldDescription>
                              Describe your target audience in detail
                            </FieldDescription>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Field
                      name="voiceAdjectives"
                      mode="array"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>Voice Adjectives</FieldLabel>
                            <FieldDescription>
                              Adjectives describing your brand voice
                            </FieldDescription>
                            <div className="space-y-2">
                              {field.state.value.map((_, i) => (
                                <form.Field
                                  key={i}
                                  name={`voiceAdjectives[${i}]`}
                                >
                                  {(subField) => (
                                    <div className="flex gap-2">
                                      <Input
                                        value={subField.state.value}
                                        onChange={(e) =>
                                          subField.handleChange(e.target.value)
                                        }
                                        placeholder="e.g., warm"
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => field.removeValue(i)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  )}
                                </form.Field>
                              ))}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => field.pushValue("")}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Adjective
                              </Button>
                            </div>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    {/* Brand Colors */}
                    <div className="grid grid-cols-3 gap-4">
                      <form.Field
                        name="primaryColor"
                        children={(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;
                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>
                                Primary Color
                              </FieldLabel>
                              <div className="flex gap-2">
                                <Input
                                  id={field.name}
                                  name={field.name}
                                  type="color"
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  aria-invalid={isInvalid}
                                  className="w-16 h-10 cursor-pointer"
                                />
                                <Input
                                  value={field.state.value}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  placeholder="#000000"
                                  className="flex-1"
                                />
                              </div>
                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      />

                      <form.Field
                        name="secondaryColor"
                        children={(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;
                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>
                                Secondary Color
                              </FieldLabel>
                              <div className="flex gap-2">
                                <Input
                                  id={field.name}
                                  name={field.name}
                                  type="color"
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  aria-invalid={isInvalid}
                                  className="w-16 h-10 cursor-pointer"
                                />
                                <Input
                                  value={field.state.value}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  placeholder="#666666"
                                  className="flex-1"
                                />
                              </div>
                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      />

                      <form.Field
                        name="tertiaryColor"
                        children={(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;
                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>
                                Tertiary Color
                              </FieldLabel>
                              <div className="flex gap-2">
                                <Input
                                  id={field.name}
                                  name={field.name}
                                  type="color"
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  aria-invalid={isInvalid}
                                  className="w-16 h-10 cursor-pointer"
                                />
                                <Input
                                  value={field.state.value}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  placeholder="#999999"
                                  className="flex-1"
                                />
                              </div>
                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      />
                    </div>
                  </FieldGroup>
                </TabsContent>

                {/* Content Tab */}
                <TabsContent value="content" className="mt-4">
                  <FieldGroup>
                    <form.Field
                      name="contentPillars"
                      mode="array"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>Content Pillars</FieldLabel>
                            <FieldDescription>
                              Main topics your content will focus on
                            </FieldDescription>
                            <div className="space-y-2">
                              {field.state.value.map((_, i) => (
                                <form.Field
                                  key={i}
                                  name={`contentPillars[${i}]`}
                                >
                                  {(subField) => (
                                    <div className="flex gap-2">
                                      <Input
                                        value={subField.state.value}
                                        onChange={(e) =>
                                          subField.handleChange(e.target.value)
                                        }
                                        placeholder="e.g., meal planning & groceries"
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => field.removeValue(i)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  )}
                                </form.Field>
                              ))}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => field.pushValue("")}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Pillar
                              </Button>
                            </div>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Field
                      name="topics"
                      mode="array"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>Suggested Topics</FieldLabel>
                            <FieldDescription>
                              Specific topics to draw inspiration from
                            </FieldDescription>
                            <div className="space-y-2">
                              {field.state.value.map((_, i) => (
                                <form.Field key={i} name={`topics[${i}]`}>
                                  {(subField) => (
                                    <div className="flex gap-2">
                                      <Input
                                        value={subField.state.value}
                                        onChange={(e) =>
                                          subField.handleChange(e.target.value)
                                        }
                                        placeholder="e.g., easy weeknight dinners"
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => field.removeValue(i)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  )}
                                </form.Field>
                              ))}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => field.pushValue("")}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Topic
                              </Button>
                            </div>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />

                    <form.Field
                      name="postCountPerDay"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Posts Per Batch
                            </FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              type="number"
                              min={1}
                              max={10}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(parseInt(e.target.value))
                              }
                              aria-invalid={isInvalid}
                            />
                            <FieldDescription>
                              Number of posts to generate in each batch (1-10)
                            </FieldDescription>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />
                  </FieldGroup>
                </TabsContent>

                {/* Rules Tab */}
                <TabsContent value="rules" className="mt-4">
                  <FieldGroup>
                    <form.Field
                      name="bannedPhrases"
                      mode="array"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>Banned Phrases</FieldLabel>
                            <FieldDescription>
                              Phrases the AI should never use
                            </FieldDescription>
                            <div className="space-y-2">
                              {field.state.value.map((_, i) => (
                                <form.Field
                                  key={i}
                                  name={`bannedPhrases[${i}]`}
                                >
                                  {(subField) => (
                                    <div className="flex gap-2">
                                      <Input
                                        value={subField.state.value}
                                        onChange={(e) =>
                                          subField.handleChange(e.target.value)
                                        }
                                        placeholder="e.g., mom guilt"
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => field.removeValue(i)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  )}
                                </form.Field>
                              ))}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => field.pushValue("")}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Phrase
                              </Button>
                            </div>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    />
                  </FieldGroup>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end pt-6">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
