import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Settings } from "lucide-react";

const FACULTY_CATEGORIES = [
  { value: "Infrastructure - Hostel", label: "Infrastructure - Hostel", description: "Hostel facilities, rooms, mess, accommodation" },
  { value: "Infrastructure - Classroom", label: "Infrastructure - Classroom", description: "Classroom facilities, furniture, equipment" },
  { value: "Infrastructure - Lab", label: "Infrastructure - Lab", description: "Laboratory equipment, software, maintenance" },
  { value: "Academic - Course", label: "Academic - Course", description: "Course content, curriculum, academic materials" },
  { value: "Academic - Exam", label: "Academic - Exam", description: "Examinations, grading, assessments" },
  { value: "Academic - Faculty", label: "Academic - Faculty", description: "Faculty behavior, teaching quality, guidance" },
  { value: "Administrative - Fee", label: "Administrative - Fee", description: "Fee payment, billing, financial issues" },
  { value: "Administrative - Certificate", label: "Administrative - Certificate", description: "Certificates, documentation, records" },
  { value: "Administrative - Library", label: "Administrative - Library", description: "Library services, books, resources" },
  { value: "IT Services", label: "IT Services", description: "Network, WiFi, computer systems, portals" },
  { value: "Canteen & Mess", label: "Canteen & Mess", description: "Food quality, canteen services, dining" },
  { value: "Security", label: "Security", description: "Campus security, safety, access control" },
  { value: "Others", label: "Others", description: "General issues not covered elsewhere" },
];

interface CategorySelectionProps {
  currentCategory?: string;
  onCategorySelected: (category: string) => void;
  userId: string;
}

export function CategorySelection({ currentCategory, onCategorySelected, userId }: CategorySelectionProps) {
  const [selectedCategory, setSelectedCategory] = useState(currentCategory || "");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSaveCategory = async () => {
    if (!selectedCategory) {
      toast({
        title: "Selection Required",
        description: "Please select a category specialization.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ 
          category_specialization: selectedCategory,
          department: selectedCategory // Also update department for compatibility
        })
        .eq("user_id", userId);

      if (error) throw error;

      toast({
        title: "Category Updated",
        description: `You are now specialized in: ${selectedCategory}`,
      });

      onCategorySelected(selectedCategory);
    } catch (error) {
      console.error("Error updating category:", error);
      toast({
        title: "Update Failed",
        description: "Failed to update category specialization.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (currentCategory) {
    return (
      <Card className="glass-card border-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <CardTitle className="text-lg">Your Specialization</CardTitle>
            </div>
            <Badge variant="secondary">{currentCategory}</Badge>
          </div>
          <CardDescription>
            You handle complaints related to: {FACULTY_CATEGORIES.find(c => c.value === currentCategory)?.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onCategorySelected("")}
          >
            <Settings className="h-4 w-4 mr-2" />
            Change Specialization
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card border-warning/20 bg-warning/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-warning" />
          Select Your Category Specialization
        </CardTitle>
        <CardDescription>
          Choose the category of complaints you want to handle. You'll only see complaints from this category.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger>
            <SelectValue placeholder="Choose your specialization category" />
          </SelectTrigger>
          <SelectContent>
            {FACULTY_CATEGORIES.map((category) => (
              <SelectItem key={category.value} value={category.value}>
                <div>
                  <div className="font-medium">{category.label}</div>
                  <div className="text-xs text-muted-foreground">{category.description}</div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Button 
          onClick={handleSaveCategory} 
          disabled={!selectedCategory || isLoading}
          className="w-full"
        >
          {isLoading ? "Saving..." : "Set Specialization"}
        </Button>
      </CardContent>
    </Card>
  );
}