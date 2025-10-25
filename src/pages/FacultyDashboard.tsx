import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { StatsCard } from "@/components/analytics/StatsCard";
import { StatusDistribution } from "@/components/analytics/StatusDistribution";
import { CheckCircle, Clock, TrendingUp, LogOut, AlertCircle, FileText } from "lucide-react";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { CommentSection } from "@/components/complaints/CommentSection";
import { ExportButton } from "@/components/complaints/ExportButton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CategorySelection } from "@/components/faculty/CategorySelection";

export default function FacultyDashboard() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStatuses, setSelectedStatuses] = useState<Record<string, "pending" | "in_progress" | "completed" | "issued">>({});
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);

  // Separate queries for better reliability
  const { data: profile, isLoading: profileLoading, error: profileError, refetch: refetchProfile } = useQuery({
    queryKey: ["faculty-profile", user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error("No user ID");
      
      const { data, error } = await supabase
        .from("profiles")
        .select("department, name, category_specialization")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Profile fetch error:", error);
        throw error;
      }

      // If no profile, create a default one
      if (!data) {
        console.log("Creating default profile for faculty user");
        const { data: newProfile, error: createError } = await supabase
          .from("profiles")
          .insert({
            user_id: user.id,
            name: 'Faculty User',
            department: null, // Will be set when category is selected
            category_specialization: null
          })
          .select("department, name, category_specialization")
          .single();

        if (createError) {
          console.error("Profile creation error:", createError);
          throw createError;
        }
        return newProfile;
      }

      return data;
    },
    enabled: !!user?.id,
    staleTime: 60000, // Cache for 1 minute
  });

  const { data: complaints = [], isLoading: complaintsLoading, error: complaintsError } = useQuery({
    queryKey: ["faculty-complaints", profile?.category_specialization],
    queryFn: async () => {
      if (!profile?.category_specialization) {
        console.log("No category specialization set, returning empty complaints");
        return [];
      }

      console.log("Fetching complaints for category:", profile.category_specialization);
      
      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .eq("department", profile.category_specialization) // Using department field for category
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) {
        console.error("Complaints fetch error:", error);
        throw error;
      }

      console.log("Found complaints:", data?.length || 0);
      console.log("Sample complaint data:", data?.[0]);
      
      // Debug: Show what we're looking for vs what exists
      if (data?.length === 0) {
        console.log("No complaints found. Debugging...");
        console.log("Looking for department =", profile.category_specialization);
        
        // Check what departments actually exist
        const { data: allComplaints } = await supabase
          .from("complaints")
          .select("department, category, title")
          .limit(10);
        
        console.log("Available complaint departments:", 
          allComplaints?.map(c => ({ dept: c.department, cat: c.category, title: c.title }))
        );
      }
      
      return data || [];
    },
    enabled: !!profile?.category_specialization,
    staleTime: 30000, // Cache for 30 seconds
  });

  // Combined loading and error states
  const isLoading = profileLoading || complaintsLoading;
  const error = profileError || complaintsError;
  
  // Create facultyData for compatibility
  const facultyData = {
    profile,
    complaints
  };

  const refetch = () => {
    // Refetch both queries
    queryClient.invalidateQueries({ queryKey: ["faculty-profile", user?.id] });
    queryClient.invalidateQueries({ queryKey: ["faculty-complaints", profile?.category_specialization] });
  };

  const handleCategorySelected = (category: string) => {
    // Refetch profile to get updated category
    refetchProfile();
  };

  // Remove these lines - we now get profile and complaints directly from separate queries

  // Realtime subscription so feedback/status updates show up for faculty immediately
  useEffect(() => {
    if (!user || !profile?.department) return;
    
    const channel = supabase
      .channel('faculty-complaints')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'complaints',
        filter: `department=eq.${profile.department}`
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['faculty-data', user.id] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, profile?.department, queryClient]);

  const updateStatusMutation = useMutation({
    mutationFn: async ({ complaintId, status }: { complaintId: string; status: "pending" | "in_progress" | "completed" | "issued" }) => {
      const { error } = await supabase
        .from("complaints")
        .update({ status })
        .eq("id", complaintId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Complaint status updated",
      });
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUpdateStatus = (complaintId: string) => {
    const status = selectedStatuses[complaintId];
    if (!status) {
      toast({
        title: "Error",
        description: "Please select a status",
        variant: "destructive",
      });
      return;
    }
    updateStatusMutation.mutate({ complaintId, status });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "outline",
      in_progress: "secondary",
      completed: "default",
      issued: "destructive",
    };
    return <Badge variant={variants[status] || "default"}>{status.replace("_", " ")}</Badge>;
  };

  const statuses = [
    { value: "in_progress", label: "In Progress" },
    { value: "completed", label: "Completed" },
    { value: "issued", label: "Issued" },
  ];

  const stats = {
    total: complaints?.length || 0,
    pending: complaints?.filter(c => c.status === "pending").length || 0,
    inProgress: complaints?.filter(c => c.status === "in_progress").length || 0,
    completed: complaints?.filter(c => c.status === "completed").length || 0,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Faculty Dashboard</h1>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell />
            <Button onClick={signOut} variant="ghost" size="sm"><LogOut className="h-4 w-4 mr-2" />Sign Out</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Category Selection */}
        {!isLoading && !error && profile && user?.id && (
          <CategorySelection
            currentCategory={profile.category_specialization}
            onCategorySelected={handleCategorySelected}
            userId={user.id}
          />
        )}

        <Card className="glass-card border-primary/20">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">Your Specialization</CardTitle>
              {error && (
                <Button 
                  onClick={() => refetch()} 
                  variant="outline" 
                  size="sm"
                  className="text-xs"
                >
                  Retry
                </Button>
              )}
            </div>
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="h-6 w-32 bg-muted animate-pulse rounded"></div>
              </div>
            ) : error ? (
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">Failed to load department</span>
              </div>
            ) : (
              <p className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                {profile?.category_specialization || "No Specialization Selected"}
              </p>
            )}
          </CardHeader>
        </Card>

        {/* Debug Information - Remove in production */}
        {process.env.NODE_ENV === 'development' && (
          <Card className="glass-card border-blue-200 bg-blue-50/50">
            <CardHeader>
              <CardTitle className="text-sm text-blue-700">Debug Information</CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              <div><strong>User ID:</strong> {user?.id}</div>
              <div><strong>Profile:</strong> {profile ? JSON.stringify(profile) : 'No profile'}</div>
              <div><strong>Category:</strong> {profile?.category_specialization || 'Not set'}</div>
              <div><strong>Department:</strong> {profile?.department || 'Not set'}</div>
              <div><strong>Complaints Count:</strong> {complaints?.length || 0}</div>
              <div><strong>Loading:</strong> {isLoading ? 'Yes' : 'No'}</div>
              <div><strong>Error:</strong> {error ? error.message : 'None'}</div>
              {complaints?.length > 0 && (
                <div><strong>Sample Complaint:</strong> {JSON.stringify(complaints[0], null, 2)}</div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatsCard title="Total Assigned" value={stats.total} icon={FileText} className="hover:scale-105 transition-transform" />
          <StatsCard title="Pending" value={stats.pending} icon={Clock} className="hover:scale-105 transition-transform" />
          <StatsCard title="In Progress" value={stats.inProgress} icon={TrendingUp} className="hover:scale-105 transition-transform" />
          <StatsCard title="Completed" value={stats.completed} icon={CheckCircle} className="hover:scale-105 transition-transform" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {complaints && <StatusDistribution complaints={complaints} />}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3 rounded-lg bg-primary/10 flex items-center justify-between">
                <span className="text-sm">High Priority Issues</span>
                <Badge variant="destructive">{complaints?.filter(c => c.priority === 'high' || c.priority === 'critical').length || 0}</Badge>
              </div>
              <div className="p-3 rounded-lg bg-secondary/10 flex items-center justify-between">
                <span className="text-sm">Requires Attention</span>
                <Badge variant="secondary">{stats.pending}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="glass-card shadow-glow">
          <CardHeader>
            <div className="flex justify-between items-center mb-2">
              <div>
                <CardTitle>Department Complaints</CardTitle>
                <CardDescription>Manage and update complaint statuses</CardDescription>
              </div>
              {complaints && <ExportButton complaints={complaints} filename="dept-complaints" />}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-4 w-4 bg-primary animate-spin rounded-full border-2 border-transparent border-t-primary"></div>
                  <span className="text-sm text-muted-foreground">Loading department complaints...</span>
                </div>
                {/* Loading skeleton */}
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center space-x-4">
                      <div className="h-4 w-1/4 bg-muted animate-pulse rounded"></div>
                      <div className="h-4 w-1/3 bg-muted animate-pulse rounded"></div>
                      <div className="h-4 w-1/6 bg-muted animate-pulse rounded"></div>
                      <div className="h-4 w-1/6 bg-muted animate-pulse rounded"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : complaints && complaints.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Current Status</TableHead>
                    <TableHead>Submitter</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Update Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {complaints.map((complaint) => {
                    const attachments = Array.isArray(complaint.attachments) ? complaint.attachments : [];
                    return (
                    <TableRow key={complaint.id}>
                      <TableCell className="font-medium">
                        {complaint.title}
                        {attachments.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {attachments.map((url: string, idx: number) => {
                              if (typeof url !== 'string' || !url) return null;
                              const isImage = /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(url);
                              
                              if (isImage) {
                                return (
                                  <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="inline-block border rounded hover:border-primary" title="View">
                                    <img src={url} alt={`Attachment ${idx + 1}`} className="h-12 w-12 object-cover" onError={(e) => { e.currentTarget.className = 'hidden'; }} />
                                  </a>
                                );
                              } else {
                                const fileExt = url.split('.').pop()?.toUpperCase() || 'FILE';
                                return (
                                  <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border bg-muted/50 text-[10px]">
                                    <FileText className="h-3 w-3" />
                                    {fileExt}
                                  </a>
                                );
                              }
                            })}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{complaint.description}</TableCell>
                      <TableCell>{getStatusBadge(complaint.status)}</TableCell>
                      <TableCell>
                        {complaint.is_anonymous ? (
                          <Badge variant="outline" className="bg-muted">Anonymous</Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">Hidden</span>
                        )}
                      </TableCell>
                      <TableCell>{new Date(complaint.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Select
                          value={selectedStatuses[complaint.id] || complaint.status}
                          onValueChange={(value: "pending" | "in_progress" | "completed" | "issued") => 
                            setSelectedStatuses(prev => ({ ...prev, [complaint.id]: value }))
                          }
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {statuses.map((status) => (
                              <SelectItem key={status.value} value={status.value}>
                                {status.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleUpdateStatus(complaint.id)}
                            disabled={updateStatusMutation.isPending}
                          >
                            Update
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedComplaint(complaint)}
                          >
                            Details
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                  })}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground">No complaints assigned to your department</p>
            )}
          </CardContent>
        </Card>
      </main>

      <Dialog open={!!selectedComplaint} onOpenChange={() => setSelectedComplaint(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{selectedComplaint?.title}</DialogTitle></DialogHeader>
          {selectedComplaint && (
            <div className="space-y-4">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-sm font-medium mb-1">Submitter</p>
                {selectedComplaint.is_anonymous ? (
                  <Badge variant="outline" className="bg-muted">Anonymous Complaint</Badge>
                ) : (
                  <p className="text-sm text-muted-foreground">Information hidden for privacy</p>
                )}
              </div>
              <div><p className="text-sm">{selectedComplaint.description}</p></div>
              <div className="flex gap-2">{getStatusBadge(selectedComplaint.status)}</div>
              <CommentSection complaintId={selectedComplaint.id} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
