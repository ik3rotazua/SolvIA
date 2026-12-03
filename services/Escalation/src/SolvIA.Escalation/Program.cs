using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Escalation");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
