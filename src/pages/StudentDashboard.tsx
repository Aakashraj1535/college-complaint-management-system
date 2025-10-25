import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ComplaintTimeline } from "@/components/complaints/ComplaintTimeline";
import { CommentSection } from "@/components/complaints/CommentSection";
import { RatingDialog } from "@/components/complaints/RatingDialog";
import { ExportButton } from "@/components/complaints/ExportButton";
import { DuplicateWarning } from "@/components/complaints/DuplicateWarning";
import { StatsCard } from "@/components/analytics/StatsCard";
import { FileText, Clock, CheckCircle, AlertCircle, Send, LogOut, Upload, X, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const CATEGORIES = ["Infrastructure - Hostel", "Infrastructure - Classroom", "Infrastructure - Lab", "Academic - Course", "Academic - Exam", "Academic - Faculty", "Administrative - Fee", "Administrative - Certificate", "Administrative - Library", "IT Services", "Canteen & Mess", "Security", "Others"];
const PRIORITIES = [
  { value: "low", label: "Low", color: "text-muted-foreground" },
  { value: "medium", label: "Medium", color: "text-warning" },
  { value: "high", label: "High", color: "text-orange-500" },
  { value: "critical", label: "Critical", color: "text-destructive" },
];

const StudentDashboard = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("medium");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [complaintToRate, setComplaintToRate] = useState<any>(null);

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ["complaints", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("complaints")
        .select("id, title, description, category, priority, status, created_at, attachments, feedback_rating, is_anonymous, department")
        .eq("student_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });

  const { data: history = [] } = useQuery({
    queryKey: ["complaint-history", selectedComplaint?.id],
    queryFn: async () => {
      if (!selectedComplaint?.id) return [];
      const { data, error } = await supabase
        .from("complaint_history")
        .select("id, field_changed, old_value, new_value, changed_at, changed_by")
        .eq("complaint_id", selectedComplaint.id)
        .order("changed_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedComplaint?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  useEffect(() => {
    if (!user?.id) return;
    
    // Debounce invalidation to prevent excessive refetches
    let invalidationTimeout: NodeJS.Timeout;
    
    const channel = supabase
      .channel("student-complaints")
      .on("postgres_changes", { 
        event: "*", 
        schema: "public", 
        table: "complaints", 
        filter: `student_id=eq.${user.id}` 
      }, () => {
        // Debounce invalidation by 1 second
        clearTimeout(invalidationTimeout);
        invalidationTimeout = setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ["complaints"] });
        }, 1000);
      })
      .subscribe();
      
    return () => { 
      clearTimeout(invalidationTimeout);
      supabase.removeChannel(channel); 
    };
  }, [user?.id, queryClient]);

  const uploadFiles = async (complaintId: string) => {
    if (attachments.length === 0) return [];
    
    // console.log('Starting file upload for complaint:', complaintId);
    
    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (const file of attachments) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${user?.id}/${complaintId}/${Date.now()}.${fileExt}`;
        
        // console.log('Uploading file:', fileName);
        
        const { error: uploadError } = await supabase.storage
          .from('complaint-attachments')
          .upload(fileName, file);

        if (uploadError) {
          console.error('Upload error for file', file.name, ':', uploadError);
          
          // Check if bucket exists
          const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
          console.log('Available buckets:', buckets);
          if (bucketError) {
            console.error('Bucket list error:', bucketError);
          }
          
          throw uploadError;
        }

        // console.log('File uploaded successfully, getting URL...');

        console.log('Getting URL for uploaded file:', fileName);

        // Try to get a public URL first
        const pubRes = await supabase.storage.from('complaint-attachments').getPublicUrl(fileName);
        let url: string | undefined = pubRes?.data?.publicUrl;

        console.log('Public URL result:', url);

        // If bucket is private or publicUrl is empty, try signed URL
        if (!url || url.includes('sign-in')) {
          console.log('Public URL not available, trying signed URL...');
          const signed = await supabase.storage.from('complaint-attachments').createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 days
          url = signed?.data?.signedUrl;
          console.log('Signed URL result:', url);
        }

        if (!url) {
          console.error('Failed to get any URL for file:', fileName);
          throw new Error(`Failed to resolve uploaded file URL for ${file.name}`);
        }
        
        console.log('✅ Final URL for', file.name, ':', url);
        uploadedUrls.push(url);
      }
      
      // console.log('All files uploaded successfully. URLs:', uploadedUrls);
    } finally {
      setUploading(false);
    }
    return uploadedUrls;
  };

  const createComplaintMutation = useMutation({
    mutationFn: async (newComplaint: any) => {
      let suggestedDept = 'General'; // Default department
      
      // Try to get auto-suggested department, but don't fail if RPC doesn't exist
      try {
        const { data: deptData, error: deptError } = await supabase
          .rpc("suggest_department", {
            complaint_title: newComplaint.title,
            complaint_description: newComplaint.description
          });
        
        if (!deptError && deptData) {
          suggestedDept = deptData;
        }
      } catch (rpcError) {
        console.warn('Department suggestion failed, using default:', rpcError);
        // Continue with default department
      }

      // Use the student's selected category as the department for faculty routing
      // If no category selected, fall back to suggested department
      const finalDepartment = newComplaint.category || suggestedDept;
      const complaintWithDept = { ...newComplaint, department: finalDepartment };
      
      console.log('Student selected category:', newComplaint.category);
      console.log('Suggested department:', suggestedDept);
      console.log('Final department assignment:', finalDepartment);
      
      const { data, error } = await supabase.from("complaints").insert([complaintWithDept]).select().single();
      if (error) {
        console.error('Insert error details:', error);
        throw new Error(`Failed to create complaint: ${error.message}`);
      }
      
      if (attachments.length > 0) {
        const urls = await uploadFiles(data.id);
        
        // Store attachments directly in the database
        // Store attachments directly in the database
        console.log('=== STORING ATTACHMENTS ===');
        console.log('Complaint ID:', data.id);
        console.log('URLs to store:', urls);
        console.log('URLs count:', urls.length);
        
        if (urls.length === 0) {
          console.error('No URLs to store!');
          throw new Error('File upload failed - no URLs generated');
        }
        
        // Store as JSON array directly
        const updateResult = await supabase
          .from("complaints")
          .update({ attachments: urls })
          .eq("id", data.id);
        
        console.log('Update result:', updateResult);
        
        if (updateResult.error) {
          console.error('Failed to store attachments:', updateResult.error);
          throw updateResult.error;
        }
        
        // Verify the data was stored correctly
        const { data: verifyData, error: verifyError } = await supabase
          .from("complaints")
          .select("id, attachments")
          .eq("id", data.id)
          .single();
          
        console.log('Verification - Stored data:', verifyData);
        console.log('Verification - Attachments type:', typeof verifyData?.attachments);
        console.log('Verification - Attachments value:', verifyData?.attachments);
        
        if (verifyError) {
          console.error('Verification error:', verifyError);
        } else if (verifyData?.attachments) {
          console.log('✅ ATTACHMENTS STORED SUCCESSFULLY');
        } else {
          console.error('❌ ATTACHMENTS NOT FOUND AFTER STORAGE');
        }
      }
      
      return data;
    },
    onSuccess: (data) => {
      toast({ title: "Success", description: "Your complaint has been filed successfully." });
      setTitle(""); setDescription(""); setCategory(""); setPriority("medium");
      setIsAnonymous(false); setAttachments([]);
      
      // Invalidate queries - let React Query handle the refetch timing
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
      queryClient.invalidateQueries({ queryKey: ["admin-complaints"] });
    },
    onError: (error) => { 
      console.error('Complaint creation error:', error);
      
      // Provide more specific error messages
      let errorMessage = error.message;
      
      if (error.message.includes('column') && error.message.includes('does not exist')) {
        errorMessage = "Database schema needs to be updated. Please run the database migration first.";
      } else if (error.message.includes('suggest_department')) {
        errorMessage = "Department suggestion service is unavailable. Your complaint will use a default department.";
      } else if (error.message.includes('RLS')) {
        errorMessage = "Permission denied. Please ensure you're logged in as a student.";
      }
      
      toast({ 
        title: "Error Creating Complaint", 
        description: errorMessage, 
        variant: "destructive" 
      }); 
    },
  });

  const testUserAuth = async () => {
    try {
      console.log('=== TESTING USER AUTHENTICATION ===');
      
      // Check current user from context
      console.log('User from context:', user);
      console.log('User ID from context:', user?.id);
      
      // Check current user from Supabase directly
      const { data: { user: supabaseUser }, error: authError } = await supabase.auth.getUser();
      console.log('User from Supabase:', supabaseUser);
      console.log('Auth error:', authError);
      
      if (authError) {
        toast({
          title: "Authentication Error",
          description: `Auth check failed: ${authError.message}`,
          variant: "destructive"
        });
        return;
      }
      
      if (!supabaseUser) {
        toast({
          title: "Not Authenticated",
          description: "No user found. Please log in again.",
          variant: "destructive"
        });
        return;
      }
      
      // Check session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      console.log('Current session:', session);
      console.log('Session error:', sessionError);
      
      toast({
        title: "Authentication Status",
        description: `User authenticated: ${supabaseUser.email} (ID: ${supabaseUser.id})`,
        variant: "default"
      });
      
    } catch (error) {
      console.error('Auth test failed:', error);
      toast({
        title: "Auth Test Failed",
        description: `Unexpected error: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const testDatabaseSchema = async () => {
    try {
      console.log('=== TESTING DATABASE SCHEMA ===');
      
      // Test if we can query the complaints table structure
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .limit(1);
      
      if (error) {
        console.error('Database query error:', error);
        toast({
          title: "Database Error",
          description: `Database access failed: ${error.message}`,
          variant: "destructive"
        });
        return;
      }
      
      console.log('✅ Database connection successful');
      
      // Test the suggest_department function
      try {
        const { data: deptData, error: rpcError } = await supabase
          .rpc('suggest_department', {
            complaint_title: 'Test wifi issue',
            complaint_description: 'Internet connection problems'
          });
        
        if (rpcError) {
          console.error('RPC function error:', rpcError);
          toast({
            title: "RPC Function Error",
            description: `suggest_department function failed: ${rpcError.message}`,
            variant: "destructive"
          });
        } else {
          console.log('✅ suggest_department function working, suggested:', deptData);
          toast({
            title: "Database Test Successful",
            description: `All database functions are working. Suggested department: ${deptData}`,
            variant: "default"
          });
        }
      } catch (rpcError) {
        console.error('RPC function not found:', rpcError);
        toast({
          title: "RPC Function Missing",
          description: "suggest_department function not found. Please run the database migration.",
          variant: "destructive"
        });
      }
      
    } catch (error) {
      console.error('Database test failed:', error);
      toast({
        title: "Database Test Failed",
        description: `Unexpected error: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const testStorageAccess = async () => {
    try {
      console.log('=== TESTING STORAGE ACCESS ===');
      
      // Test bucket access
      const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
      console.log('Available buckets:', buckets);
      
      if (bucketError) {
        console.error('Bucket access error:', bucketError);
        toast({
          title: "Storage Error",
          description: `Bucket access failed: ${bucketError.message}`,
          variant: "destructive"
        });
        return;
      }
      
      // Check if complaint-attachments bucket exists
      const complaintBucket = buckets?.find(b => b.name === 'complaint-attachments');
      console.log('Complaint attachments bucket:', complaintBucket);
      
      if (!complaintBucket) {
        console.error('complaint-attachments bucket not found!');
        toast({
          title: "Storage Error",
          description: "complaint-attachments bucket not found. Creating bucket may be required.",
          variant: "destructive"
        });
        
        // Try to create the bucket
        try {
          const { error: createError } = await supabase.storage.createBucket('complaint-attachments', {
            public: true,
            allowedMimeTypes: ['image/*', 'video/*', 'application/pdf'],
            fileSizeLimit: 50 * 1024 * 1024 // 50MB
          });
          
          if (createError) {
            console.error('Failed to create bucket:', createError);
          } else {
            console.log('✅ Bucket created successfully');
            toast({
              title: "Bucket Created",
              description: "complaint-attachments bucket has been created",
            });
          }
        } catch (createErr) {
          console.error('Bucket creation failed:', createErr);
        }
        return;
      }
      
      // Test file listing in bucket
      const { data: files, error: listError } = await supabase.storage
        .from('complaint-attachments')
        .list('', { limit: 5 });
        
      console.log('Files in bucket:', files?.length || 0, 'files');
      if (listError) {
        console.error('File listing error:', listError);
      }
      
      toast({
        title: "Storage Test Complete",
        description: `Bucket exists with ${files?.length || 0} files. Check console for details.`,
      });
      
    } catch (error) {
      console.error('Storage test failed:', error);
      toast({
        title: "Storage Test Failed",
        description: "Check console for error details",
        variant: "destructive"
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const validFiles = newFiles.filter(file => {
        const isValid = file.size <= 50 * 1024 * 1024; // 50MB
        if (!isValid) {
          toast({ title: "File too large", description: `${file.name} exceeds 50MB limit.`, variant: "destructive" });
        }
        return isValid;
      });
      setAttachments(prev => [...prev, ...validFiles].slice(0, 5)); // Max 5 files
    }
  };

  const removeFile = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if user is authenticated
    if (!user || !user.id) {
      toast({ 
        title: "Authentication Error", 
        description: "You must be logged in to submit a complaint. Please refresh and try again.", 
        variant: "destructive" 
      });
      return;
    }
    
    if (!title.trim() || !description.trim() || !category) {
      toast({ title: "Error", description: "Please fill in all fields.", variant: "destructive" });
      return;
    }
    
    console.log('Submitting complaint with user ID:', user.id);
    
    // Create complaint data - your database has all required columns
    const complaintData = {
      student_id: user.id, 
      title: title.trim(), 
      description: description.trim(), 
      category,
      priority,
      is_anonymous: isAnonymous,
      status: "pending" as const
    };

    console.log('Final complaint data:', complaintData);
    createComplaintMutation.mutate(complaintData);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pending: { variant: "secondary", icon: Clock },
      in_progress: { variant: "default", icon: AlertCircle },
      completed: { variant: "default", icon: CheckCircle, className: "bg-success text-success-foreground" },
      issued: { variant: "destructive", icon: AlertCircle },
    };
    const config = variants[status] || variants.pending;
    const Icon = config.icon;
    return <Badge variant={config.variant} className={config.className}><Icon className="h-3 w-3 mr-1" />{status.replace('_', ' ')}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const config = PRIORITIES.find(p => p.value === priority) || PRIORITIES[1];
    return <Badge variant="outline" className={config.color}>{config.label}</Badge>;
  };

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === "pending").length,
    inProgress: complaints.filter(c => c.status === "in_progress").length,
    completed: complaints.filter(c => c.status === "completed").length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Student Dashboard</h1>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell />
            <Button onClick={signOut} variant="ghost" size="sm"><LogOut className="h-4 w-4 mr-2" />Sign Out</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatsCard title="Total Complaints" value={stats.total} icon={FileText} className="hover:scale-105 transition-transform" />
          <StatsCard title="Pending" value={stats.pending} icon={Clock} className="hover:scale-105 transition-transform" />
          <StatsCard title="In Progress" value={stats.inProgress} icon={AlertCircle} className="hover:scale-105 transition-transform" />
          <StatsCard title="Completed" value={stats.completed} icon={CheckCircle} className="hover:scale-105 transition-transform" />
        </div>

        <Card className="glass-card shadow-glow">
          <CardHeader><CardTitle className="flex items-center gap-2"><Send className="h-5 w-5" />File a New Complaint</CardTitle></CardHeader>
          <CardContent>
            {!user || !user.id ? (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
                <h3 className="text-lg font-semibold mb-2">Authentication Required</h3>
                <p className="text-muted-foreground mb-4">You must be logged in to submit a complaint.</p>
                <Button onClick={() => window.location.reload()} variant="outline">
                  Refresh Page
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><label className="text-sm font-medium">Title</label><Input placeholder="Brief description" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
                <div className="space-y-2"><label className="text-sm font-medium">Category</label>
                  <Select value={category} onValueChange={setCategory} required>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>{CATEGORIES.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><label className="text-sm font-medium">Priority</label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><label className="text-sm font-medium">Description</label><Textarea placeholder="Detailed information" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} required /></div>
              
              {title && description && (
                <DuplicateWarning title={title} description={description} />
              )}
              
              <div className="flex items-center space-x-2 p-3 bg-accent/30 rounded-lg">
                <Switch id="anonymous" checked={isAnonymous} onCheckedChange={setIsAnonymous} />
                <Label htmlFor="anonymous" className="cursor-pointer">Submit anonymously (Admin can still view your profile)</Label>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Attach Evidence (Images/Videos - Max 5 files, 50MB each)
                </Label>
                <Input type="file" accept="image/*,video/*,application/pdf" multiple onChange={handleFileChange} className="cursor-pointer" />
                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {attachments.map((file, idx) => (
                      <Badge key={idx} variant="secondary" className="pl-2 pr-1 py-1">
                        {file.name.slice(0, 20)}
                        <Button type="button" variant="ghost" size="sm" className="h-5 w-5 p-0 ml-1" onClick={() => removeFile(idx)}>
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={createComplaintMutation.isPending || uploading} className="flex-1">
                  {uploading ? "Uploading files..." : createComplaintMutation.isPending ? "Submitting..." : "Submit Complaint"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={testUserAuth}
                  disabled={createComplaintMutation.isPending || uploading}
                  size="sm"
                >
                  Test Auth
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={testDatabaseSchema}
                  disabled={createComplaintMutation.isPending || uploading}
                  size="sm"
                >
                  Test Database
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={testStorageAccess}
                  disabled={createComplaintMutation.isPending || uploading}
                  size="sm"
                >
                  Test Storage
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={async () => {
                    try {
                      console.log('=== TESTING SUPABASE CONNECTION ===');
                      
                      // Test basic Supabase connection
                      console.log('Testing Supabase connection...');
                      
                      // Test auth status
                      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                      console.log('Current session:', session?.user?.id || 'No session');
                      
                      if (sessionError) {
                        console.error('Session error:', sessionError);
                      }
                      
                      // Test database access
                      const { data: testData, error: dbError } = await supabase
                        .from("complaints")
                        .select("id")
                        .limit(1);
                      
                      if (dbError) {
                        console.error('Database access failed:', dbError);
                      } else {
                        console.log('✅ Database access works');
                      }
                      
                      // Test storage access with more details
                      try {
                        const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
                        console.log('Storage API response:', { buckets, error: bucketError });
                        
                        if (bucketError) {
                          console.error('Storage API error details:', bucketError);
                        }
                      } catch (storageErr) {
                        console.error('Storage API exception:', storageErr);
                      }
                      
                      toast({
                        title: "Connection Test Complete",
                        description: "Check console for detailed results",
                      });
                      
                    } catch (error) {
                      console.error('Connection test error:', error);
                    }
                  }}
                  disabled={createComplaintMutation.isPending || uploading}
                  size="sm"
                >
                  Test Connection
                </Button>
              </div>
            </form>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card shadow-glow">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>My Complaints</CardTitle>
              <ExportButton complaints={complaints} filename="my-complaints" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full" />)}</div> : complaints.length === 0 ? <p className="text-center text-muted-foreground py-8">No complaints yet.</p> :
              <div className="space-y-3">
                {complaints.map(c => <div key={c.id} onClick={() => setSelectedComplaint(c)} className="p-4 rounded-lg border bg-card hover:bg-accent/50 cursor-pointer transition-all hover:shadow-md">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold">{c.title}</h3>
                    <div className="flex gap-2">
                      {getPriorityBadge(c.priority)}
                      {getStatusBadge(c.status)}
                      {c.status === "completed" && !c.feedback_rating && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setComplaintToRate(c);
                            setRatingDialogOpen(true);
                          }}
                        >
                          Rate
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{c.description}</p>
                  {c.attachments && Array.isArray(c.attachments) && c.attachments.length > 0 && (
                    <div className="mb-2">
                      <div className="flex flex-wrap gap-2">
                        {c.attachments.map((url: string, idx: number) => {
                          if (typeof url !== 'string' || !url) return null;
                          const isImage = /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(url);
                          
                          if (isImage) {
                            return (
                              <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="group relative overflow-hidden rounded border hover:border-primary transition-all" title="View">
                                <img src={url} alt={`Attachment ${idx + 1}`} className="h-16 w-16 object-cover group-hover:scale-110 transition-transform" onError={(e) => { e.currentTarget.className = 'hidden'; }} />
                              </a>
                            );
                          } else {
                            const fileExt = url.split('.').pop()?.toUpperCase() || 'FILE';
                            return (
                              <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-2 py-1 rounded border hover:border-primary transition-all bg-muted/50 text-xs">
                                <FileText className="h-4 w-4 text-primary" />
                                <span>{fileExt}</span>
                              </a>
                            );
                          }
                        })}
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-muted-foreground"><span>{c.category}</span>{c.department && <span>Dept: {c.department}</span>}<span>{new Date(c.created_at).toLocaleDateString()}</span></div>
                </div>)}
              </div>
            }
          </CardContent>
        </Card>
      </main>

      <Dialog open={!!selectedComplaint} onOpenChange={() => setSelectedComplaint(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{selectedComplaint?.title}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">{selectedComplaint && getPriorityBadge(selectedComplaint.priority)}{selectedComplaint && getStatusBadge(selectedComplaint.status)}</div>
            <div><h4 className="font-semibold mb-2">Description</h4><p className="text-sm text-muted-foreground">{selectedComplaint?.description}</p></div>
            <ComplaintTimeline history={history} />
            {selectedComplaint && (
              <CommentSection complaintId={selectedComplaint.id} />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {complaintToRate && (
        <RatingDialog
          complaintId={complaintToRate.id}
          complaintTitle={complaintToRate.title}
          open={ratingDialogOpen}
          onOpenChange={setRatingDialogOpen}
        />
      )}
    </div>
  );
};

export default StudentDashboard;
