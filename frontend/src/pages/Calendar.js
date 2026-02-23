import { useState, useEffect } from "react";
import { getCalendarEvents } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, MapPin, Clock, User } from "lucide-react";
import { toast } from "sonner";

const Calendar = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    fetchEvents();
  }, [currentDate]);

  const fetchEvents = async () => {
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const startDate = new Date(year, month, 1).toISOString().split("T")[0];
      const endDate = new Date(year, month + 1, 0).toISOString().split("T")[0];
      
      const response = await getCalendarEvents(startDate, endDate);
      setEvents(response.data);
    } catch (error) {
      toast.error("Hiba az események betöltésekor");
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

    const days = [];
    
    // Previous month days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDay - 1; i >= 0; i--) {
      days.push({
        day: prevMonthLastDay - i,
        currentMonth: false,
        date: new Date(year, month - 1, prevMonthLastDay - i)
      });
    }
    
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        day: i,
        currentMonth: true,
        date: new Date(year, month, i)
      });
    }
    
    // Next month days
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        day: i,
        currentMonth: false,
        date: new Date(year, month + 1, i)
      });
    }
    
    return days;
  };

  const getEventsForDate = (date) => {
    const dateStr = date.toISOString().split("T")[0];
    return events.filter(e => e.date === dateStr);
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const today = () => {
    setCurrentDate(new Date());
  };

  const isToday = (date) => {
    const now = new Date();
    return date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-amber-500",
      scheduled: "bg-blue-500",
      in_progress: "bg-cyan-500",
      completed: "bg-emerald-500",
      cancelled: "bg-red-500"
    };
    return colors[status] || "bg-zinc-500";
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { label: "Függőben", class: "status-pending" },
      scheduled: { label: "Ütemezve", class: "status-scheduled" },
      in_progress: { label: "Folyamatban", class: "status-in_progress" },
      completed: { label: "Befejezve", class: "status-completed" },
      cancelled: { label: "Törölve", class: "status-cancelled" }
    };
    const s = statusMap[status] || { label: status, class: "status-pending" };
    return <Badge className={`${s.class} text-xs`}>{s.label}</Badge>;
  };

  const monthNames = [
    "Január", "Február", "Március", "Április", "Május", "Június",
    "Július", "Augusztus", "Szeptember", "Október", "November", "December"
  ];

  const dayNames = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];

  const days = getDaysInMonth(currentDate);

  // Get selected day events
  const [selectedDate, setSelectedDate] = useState(new Date());
  const selectedEvents = getEventsForDate(selectedDate);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="calendar-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
          Naptár
        </h1>
        <p className="text-zinc-500 mt-1">Ütemezett munkák áttekintése</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="lg:col-span-2 bg-zinc-900 border-zinc-800">
          <CardHeader className="border-b border-zinc-800">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={prevMonth} className="text-zinc-400 hover:text-white">
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button variant="outline" onClick={today} className="text-zinc-400 border-zinc-700 hover:text-white text-sm">
                  Ma
                </Button>
                <Button variant="ghost" size="icon" onClick={nextMonth} className="text-zinc-400 hover:text-white">
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {dayNames.map((day) => (
                <div key={day} className="text-center text-xs font-bold uppercase tracking-wider text-zinc-500 py-2">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((day, index) => {
                const dayEvents = getEventsForDate(day.date);
                const isSelected = selectedDate.toDateString() === day.date.toDateString();
                
                return (
                  <button
                    key={index}
                    onClick={() => setSelectedDate(day.date)}
                    className={`
                      relative min-h-[80px] p-2 text-left rounded-sm transition-all
                      ${day.currentMonth ? "bg-zinc-900" : "bg-zinc-950"}
                      ${isToday(day.date) ? "ring-2 ring-yellow-500" : ""}
                      ${isSelected ? "bg-zinc-800" : "hover:bg-zinc-800/50"}
                    `}
                    data-testid={`calendar-day-${day.date.toISOString().split("T")[0]}`}
                  >
                    <span className={`
                      text-sm font-medium
                      ${day.currentMonth ? "text-white" : "text-zinc-600"}
                      ${isToday(day.date) ? "text-yellow-500" : ""}
                    `}>
                      {day.day}
                    </span>
                    {dayEvents.length > 0 && (
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 2).map((event, i) => (
                          <div
                            key={i}
                            className={`h-1.5 rounded-full ${getStatusColor(event.status)}`}
                            title={event.title}
                          />
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="text-[10px] text-zinc-500">+{dayEvents.length - 2}</span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Selected day events */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="border-b border-zinc-800">
            <CardTitle className="text-lg font-bold text-white flex items-center gap-2" style={{ fontFamily: 'var(--font-heading)' }}>
              <CalendarIcon className="h-5 w-5 text-yellow-500" />
              {selectedDate.toLocaleDateString("hu-HU", { month: "long", day: "numeric", weekday: "long" })}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {selectedEvents.length > 0 ? (
              <div className="space-y-4">
                {selectedEvents.map((event) => (
                  <div key={event.id} className="bg-zinc-950 border border-zinc-800 rounded-sm p-4 space-y-3" data-testid={`event-${event.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-white">{event.title}</h4>
                      {getStatusBadge(event.status)}
                    </div>
                    <div className="space-y-2 text-xs text-zinc-400">
                      {event.time && (
                        <div className="flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          <span>{event.time}</span>
                        </div>
                      )}
                      {event.customer_name && (
                        <div className="flex items-center gap-2">
                          <User className="h-3 w-3" />
                          <span>{event.customer_name}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3 w-3" />
                        <span>{event.address}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <CalendarIcon className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
                <p className="text-zinc-500">Nincs ütemezett munka ezen a napon</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Calendar;
